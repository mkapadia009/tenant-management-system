import { Request, Response } from 'express';
import { PrismaClient, TransactionStatus, TransactionType } from '@prisma/client';

const prisma = new PrismaClient();

export const getTenantTransactions = async (req: Request, res: Response): Promise<void> => {
    try {
        const tenantId = req.headers['x-tenant-id'] as string;
        const secret = req.headers['x-integration-secret'] as string;

        if (!tenantId || !secret) {
            res.status(401).json({ status: 'error', message: 'Missing authentication headers' });
            return;
        }

        // 1. Verify Authentication
        const client = await prisma.client.findUnique({
            where: { id: tenantId }
        });

        if (!client) {
            res.status(404).json({ status: 'error', message: 'Tenant not found' });
            return;
        }

        if (client.webhookSecret !== secret) {
            res.status(401).json({ status: 'error', message: 'Invalid integration secret' });
            return;
        }

        // 2. Parse Query Parameters
        const page = parseInt(req.query.page as string) || 1;
        const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
        const skip = (page - 1) * limit;

        const { start_date, end_date, type, status, search } = req.query;

        // 3. Build Query Filters
        const whereClause: any = {
            clientId: tenantId
        };

        if (status) {
            whereClause.status = status as TransactionStatus;
        }

        if (type) {
            whereClause.type = type as TransactionType;
        }

        if (start_date || end_date) {
            whereClause.transactionDate = {};
            if (start_date) whereClause.transactionDate.gte = new Date(start_date as string);
            if (end_date) whereClause.transactionDate.lte = new Date(end_date as string);
        }

        if (search) {
            const searchTerm = search as string;
            whereClause.OR = [
                { description: { contains: searchTerm, mode: 'insensitive' } },
                { externalId: { contains: searchTerm, mode: 'insensitive' } }
            ];
        }

        // 4. Execute Query
        const [total, transactions] = await prisma.$transaction([
            prisma.transaction.count({ where: whereClause }),
            prisma.transaction.findMany({
                where: whereClause,
                skip,
                take: limit,
                orderBy: { transactionDate: 'desc' }
            })
        ]);

        // 5. Format Response
        const totalPages = Math.ceil(total / limit);

        // 6. Audit Log
        await prisma.auditLog.create({
            data: {
                action: 'EXTERNAL_TRANSACTIONS_FETCHED',
                entity: 'Client',
                entityId: tenantId,
                details: {
                    query: req.query,
                    recordCount: transactions.length,
                    userAgent: req.headers['user-agent']
                },
                ipAddress: req.ip
            }
        });

        const formattedTransactions = transactions.map(tx => ({
            id: tx.id,
            amount: Number(tx.amount), // Convert Decimal to number for JSON
            type: tx.type,
            status: tx.status,
            method: tx.method,
            description: tx.description,
            external_id: tx.externalId,
            metadata: tx.metadata || {},
            transaction_date: tx.transactionDate,
            created_at: tx.createdAt
        }));

        res.json({
            status: 'success',
            meta: {
                total_count: total,
                page,
                limit,
                total_pages: totalPages,
                active_filters: {
                    status,
                    type,
                    search,
                    start_date,
                    end_date
                }
            },
            data: formattedTransactions
        });

    } catch (error) {
        console.error('Error fetching tenant transactions:', error);
        res.status(500).json({ status: 'error', message: 'Internal server error' });
    }
};
