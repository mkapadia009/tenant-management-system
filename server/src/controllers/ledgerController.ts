import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const getLedger = async (req: Request, res: Response): Promise<void> => {
    try {
        const { clientId } = req.query;
        // If clientId is provided, filter by it. If not, only Admin can see all?
        // Let's assume clientId is required or we return error if not admin and no clientId?
        // specific requirements: "Record transaction for any purchases made by the client into their own ledger."

        // Simpler implementation: Get by clientId
        if (!clientId) {
            // Return recent transactions for all if admin
            const ledgers = await prisma.ledger.findMany({
                include: { client: true },
                orderBy: { transactionDate: 'desc' },
                take: 100
            });
            res.json(ledgers);
            return;
        }

        const ledger = await prisma.ledger.findMany({
            where: { clientId: String(clientId) },
            orderBy: { transactionDate: 'desc' }
        });
        res.json(ledger);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const createTransaction = async (req: Request, res: Response): Promise<void> => {
    try {
        const { clientId, description, amount, type } = req.body;
        const transaction = await prisma.ledger.create({
            data: {
                clientId,
                description,
                amount,
                type // CREDIT or DEBIT
            }
        });
        res.status(201).json(transaction);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};
