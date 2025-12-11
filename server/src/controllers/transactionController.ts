import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const createTransaction = async (req: Request, res: Response): Promise<void> => {
    try {
        const { clientId, amount, type, method, description } = req.body;

        const transaction = await prisma.transaction.create({
            data: {
                clientId,
                amount,
                type,
                method,
                description,
                status: 'DRAFT'
            }
        });

        res.status(201).json(transaction);
    } catch (error) {
        console.error('Error creating transaction:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};

export const getTransactions = async (req: Request, res: Response): Promise<void> => {
    try {
        const { clientId, status } = req.query;

        const whereClause: any = {};
        if (clientId) whereClause.clientId = String(clientId);
        if (status) whereClause.status = String(status);

        const transactions = await prisma.transaction.findMany({
            where: whereClause,
            include: { client: { select: { name: true } } },
            orderBy: { transactionDate: 'desc' }
        });

        res.json(transactions);
    } catch (error) {
        console.error('Error fetching transactions:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};

export const updateTransactionStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { status } = req.body; // Expect CONFIRMED or CANCELLED

        const transaction = await prisma.transaction.findUnique({
            where: { id }
        });

        if (!transaction) {
            res.status(404).json({ message: 'Transaction not found' });
            return;
        }

        if (transaction.status === 'CONFIRMED') {
            res.status(400).json({ message: 'Transaction is already confirmed' });
            return;
        }

        if (transaction.status === 'CANCELLED') {
            res.status(400).json({ message: 'Transaction is already cancelled' });
            return;
        }


        // Use transaction to ensure atomicity
        const result = await prisma.$transaction(async (prisma) => {
            const updatedTransaction = await prisma.transaction.update({
                where: { id },
                data: { status }
            });

            if (status === 'CONFIRMED') {
                // Create Ledger Entry
                // Map TransactionType to Ledger Type (CREDIT/DEBIT)
                // PAYMENT -> CREDIT
                // REFUND -> DEBIT
                // CHARGE -> DEBIT
                // DISCOUNT -> CREDIT (Technically reduces amount due, but in ledger usually credit?)
                // Actually, let's look at Ledger model. type is String // CREDIT, DEBIT.
                // Logic:
                // Incoming money (Payment): CREDIT
                // Outgoing money (Refund): DEBIT
                // Charge (Bill): DEBIT (Increases balance due? Or is ledger purely cash flow?)
                // Usually Ledger tracks "Account Balance".
                // If I pay, my balance (debt) goes down.
                // Let's assume:
                // CREDIT = Money received by system (Payment)
                // DEBIT = Money returned (Refund) or Charge applied?

                // Let's stick with the user request: "record if discounts and refund is given and we will also record charges"
                // Standard Accounting:
                // Asset (Cash) increases on Debit, Revenue increases on Credit.
                // Client Account:
                // Invoice (Charge) -> Debit Client Account (Increases AR)
                // Payment -> Credit Client Account (Decreases AR)

                // So:
                // PAYMENT -> CREDIT
                // CHARGE -> DEBIT
                // REFUND -> DEBIT (Wait, refund implies we pay back, so AR increases? Or we pay cash?)
                // If we refund a payment, we reverse the payment. So DEBIT.
                // DISCOUNT -> CREDIT (Reduces amount due)

                let ledgerType = 'CREDIT';
                if (['CHARGE', 'REFUND', 'ADJ_DEBIT'].includes(updatedTransaction.type)) {
                    ledgerType = 'DEBIT';
                }

                await prisma.ledger.create({
                    data: {
                        clientId: updatedTransaction.clientId,
                        description: `[${updatedTransaction.type}] ${updatedTransaction.description || ''}`,
                        amount: updatedTransaction.amount,
                        type: ledgerType,
                        transactionDate: updatedTransaction.transactionDate
                    }
                });
            }

            return updatedTransaction;
        });

        res.json(result);

    } catch (error) {
        console.error('Error updating transaction status:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};

export const deleteTransaction = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        const transaction = await prisma.transaction.findUnique({ where: { id } });

        if (!transaction) {
            res.status(404).json({ message: 'Transaction not found' });
            return;
        }

        if (transaction.status !== 'DRAFT') {
            res.status(400).json({ message: 'Only DRAFT transactions can be deleted' });
            return;
        }

        await prisma.transaction.delete({ where: { id } });
        res.status(200).json({ message: 'Transaction deleted' });
    } catch (error) {
        console.error('Error deleting transaction:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};

export const updateTransaction = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { clientId, amount, type, method, description } = req.body;

        const transaction = await prisma.transaction.findUnique({ where: { id } });

        if (!transaction) {
            res.status(404).json({ message: 'Transaction not found' });
            return;
        }

        if (transaction.status !== 'DRAFT') {
            res.status(400).json({ message: 'Only DRAFT transactions can be edited' });
            return;
        }

        const updatedTransaction = await prisma.transaction.update({
            where: { id },
            data: {
                clientId,
                amount,
                type,
                method,
                description
            }
        });

        res.json(updatedTransaction);
    } catch (error) {
        console.error('Error updating transaction:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};
