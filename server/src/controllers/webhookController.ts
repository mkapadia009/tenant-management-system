import { Request, Response } from 'express';
import { PrismaClient, TransactionType, TransactionMethod, TransactionStatus } from '@prisma/client';

const prisma = new PrismaClient();
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'your-webhook-secret';

interface ExternalTransactionPayload {
    tenant_id: string;
    payment_collection_id: string;
    product_id: string;
    amount: number | string;
    percentage: number | string;
    order_id: string;
    user_id: string;
    config: any; // JSON
}

export const handleExternalTransaction = async (req: Request, res: Response): Promise<void> => {
    try {
        // 2. Validate Payload
        // Simple manual validation, could use Zod/Joi
        const payload = req.body as ExternalTransactionPayload;
        if (!payload.tenant_id || !payload.amount || !payload.percentage || !payload.order_id) {
            res.status(400).json({ status: 'error', message: 'Invalid payload structure' });
            return;
        }

        const tenantId = payload.tenant_id;
        // Ensure tenant exists
        const client = await prisma.client.findUnique({ where: { id: tenantId } });
        if (!client) {
            res.status(404).json({ status: 'error', message: 'Tenant not found' });
            return;
        }

        // 1. Check Secret (Per Tenant)
        const secret = req.headers['x-webhook-secret'];
        // Fallback to global only if client has no specific secret (migration path), or strictly enforce client secret.
        // User request: "each client... will have their own... secret".
        const expectedSecret = client.webhookSecret || WEBHOOK_SECRET;

        if (secret !== expectedSecret) {
            res.status(401).json({ status: 'error', message: 'Invalid source/secret' });
            return;
        }

        // 3. Prevent Duplicates (Atomic check via unique constraint would handle this, but explicit check is nice)
        const existingTx = await prisma.transaction.findUnique({
            where: { externalId: payload.order_id }
        });
        if (existingTx) {
            // Idempotency: If already processed, return success to stop retries
            res.status(200).json({ status: 'success', message: 'Transaction already processed' });
            return;
        }

        // 4. Calculate Commission
        const amount = Number(payload.amount);
        const percentage = Number(payload.percentage);

        let commissionAmount = 0;
        if (!isNaN(amount) && !isNaN(percentage)) {
            commissionAmount = amount * (percentage / 100);
        } else {
            res.status(400).json({ status: 'error', message: 'Invalid numeric values for amount or percentage' });
            return;
        }

        // 5. Create Transaction
        const transaction = await prisma.transaction.create({
            data: {
                clientId: tenantId,
                amount: commissionAmount,
                type: TransactionType.CHARGE, // It's a charge to the tenant (commission)
                method: TransactionMethod.ONLINE, // External system
                status: TransactionStatus.DRAFT, // Pending admin confirmation
                description: `Commission for Order ${payload.order_id}`,
                externalId: payload.order_id,
                metadata: payload as any, // Store full payload
                transactionDate: new Date()
            }
        });

        // Audit Log
        await prisma.auditLog.create({
            data: {
                action: 'WEBHOOK_TRANSACTION_RECEIVED',
                entity: 'Client',
                entityId: tenantId,
                details: {
                    payload: payload as any,
                    transactionId: transaction.id
                },
                ipAddress: req.ip
            }
        });

        // 6. Response
        res.status(200).json({
            status: 'success',
            message: 'Transaction processed successfully',
            data: transaction
        });

    } catch (error) {
        console.error('Webhook Error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Transaction failed'
        });
    }
};
