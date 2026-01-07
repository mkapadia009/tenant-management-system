import { Request, Response } from 'express';
import { PrismaClient, TransactionType, TransactionMethod, TransactionStatus } from '@prisma/client';
import { processPayment } from '../services/reconciliationService';

const prisma = new PrismaClient();
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'your-webhook-secret';

interface ExternalTransactionPayload {
    tenant_id: string;
    amount: number | string;
    order_id: string;
    payment_id?: string;
    transaction_id?: string;
    type?: string; // 'PAYMENT' or 'CHARGE'
    status?: string; // e.g. 'paid'
    percentage?: number | string; // Optional if it's a payment
    config?: any;
}

export const handleExternalTransaction = async (req: Request, res: Response): Promise<void> => {
    try {
        const payload = req.body as ExternalTransactionPayload;

        // Basic Validation
        if (!payload.tenant_id || !payload.amount || !payload.order_id) {
            res.status(400).json({ status: 'error', message: 'Invalid payload structure' });
            return;
        }

        const tenantId = payload.tenant_id;
        const client = await prisma.client.findUnique({ where: { id: tenantId } });
        if (!client) {
            res.status(404).json({ status: 'error', message: 'Tenant not found' });
            return;
        }

        // Secret Check
        const secret = req.headers['x-webhook-secret'];
        const expectedSecret = client.webhookSecret || WEBHOOK_SECRET;
        if (secret !== expectedSecret) {
            res.status(401).json({ status: 'error', message: 'Invalid source/secret' });
            return;
        }

        // --- NEW LOGIC: DETERMINE EVENT TYPE ---
        // If status is 'paid' OR type is explicitly 'PAYMENT', treat as Cash In (Ledger Credit)
        // Otherwise treat as Charge (Commission)

        const isPayment = payload.status === 'paid' || payload.type === 'PAYMENT';

        if (isPayment) {
            // 1. Process as Payment (FIFO Reconciliation)
            const result = await processPayment(
                tenantId,
                Number(payload.amount),
                `External Payment: Ref ${payload.order_id}`,
                payload.order_id
            );

            // Audit
            await prisma.auditLog.create({
                data: {
                    action: 'WEBHOOK_PAYMENT_RECEIVED',
                    entity: 'Client',
                    entityId: tenantId,
                    details: { payload, ledgerDetails: result } as any
                }
            });

            res.status(200).json({
                status: 'success',
                message: 'Payment recorded and reconciled',
                data: result
            });

        } else {
            // 2. Process as Charge (Commission) - EXISTING LOGIC
            // Ensure percentage exists for calculation
            const percentage = Number(payload.percentage);
            if (isNaN(percentage)) {
                res.status(400).json({ status: 'error', message: 'Missing percentage for charge' });
                return;
            }

            const amount = Number(payload.amount);
            const commissionAmount = amount * (percentage / 100);

            // Idempotency Check
            const existingTx = await prisma.transaction.findUnique({
                where: { externalId: payload.order_id }
            });
            if (existingTx) {
                res.status(200).json({ status: 'success', message: 'Transaction already processed' });
                return;
            }

            const transaction = await prisma.transaction.create({
                data: {
                    clientId: tenantId,
                    amount: commissionAmount,
                    type: TransactionType.CHARGE,
                    method: TransactionMethod.ONLINE,
                    status: TransactionStatus.UNPAID,
                    amountPaid: 0,
                    balanceDue: commissionAmount,
                    description: `Commission for Order ${payload.order_id}`,
                    externalId: payload.order_id,
                    paymentId: payload.payment_id,
                    providerTransactionId: payload.transaction_id,
                    metadata: payload as any,
                    transactionDate: new Date()
                }
            });

            await prisma.auditLog.create({
                data: {
                    action: 'WEBHOOK_TRANSACTION_RECEIVED',
                    entity: 'Client',
                    entityId: tenantId,
                    details: { payload, transactionId: transaction.id } as any
                }
            });

            res.status(200).json({
                status: 'success',
                message: 'Transaction charge created',
                data: transaction
            });
        }

    } catch (error) {
        console.error('Webhook Error:', error);
        res.status(500).json({ status: 'error', message: 'Processing failed' });
    }
};

