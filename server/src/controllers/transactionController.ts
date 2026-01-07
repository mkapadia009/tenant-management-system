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
                amountPaid: 0,
                balanceDue: amount,
                type,
                method,
                description,
                status: 'UNPAID'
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
        const { clientId, status, paymentId, providerTransactionId } = req.query;

        const whereClause: any = {};
        if (clientId) whereClause.clientId = String(clientId);
        if (status) whereClause.status = String(status);
        if (paymentId) whereClause.paymentId = { contains: String(paymentId), mode: 'insensitive' };
        if (providerTransactionId) whereClause.providerTransactionId = { contains: String(providerTransactionId), mode: 'insensitive' };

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
        const { status } = req.body; // Expect PAID, PARTIAL (Manual), or CANCELLED

        const transaction = await prisma.transaction.findUnique({
            where: { id }
        });

        if (!transaction) {
            res.status(404).json({ message: 'Transaction not found' });
            return;
        }

        if (transaction.status === 'PAID') {
            res.status(400).json({ message: 'Transaction is already paid' });
            return;
        }

        if (transaction.status === 'CANCELLED') {
            res.status(400).json({ message: 'Transaction is already cancelled' });
            return;
        }

        // Use transaction to ensure atomicity
        const result = await prisma.$transaction(async (prisma) => {
            let updatedTransaction;

            if (status === 'PAID') {
                // Full Payment
                // 1. Create Ledger Entry (Payment)
                const ledgerEntry = await prisma.ledger.create({
                    data: {
                        clientId: transaction.clientId,
                        description: `[Payment] For ${transaction.description || 'Transaction'}`,
                        amount: transaction.amount,
                        type: 'CREDIT',
                        status: 'ALLOCATED',
                        unallocatedAmount: 0,
                        transactionDate: new Date()
                    }
                });

                // 2. Create Allocation
                await prisma.transactionAllocation.create({
                    data: {
                        transactionId: transaction.id,
                        ledgerId: ledgerEntry.id,
                        amount: transaction.amount
                    }
                });

                // 3. Update Transaction
                updatedTransaction = await prisma.transaction.update({
                    where: { id },
                    data: {
                        status: 'PAID',
                        amountPaid: transaction.amount,
                        balanceDue: 0
                    }
                });

            } else {
                // For Cancelled or other status updates without money movement
                updatedTransaction = await prisma.transaction.update({
                    where: { id },
                    data: { status }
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

        if (transaction.status !== 'UNPAID') {
            res.status(400).json({ message: 'Only UNPAID transactions can be deleted' });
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

        if (transaction.status !== 'UNPAID') {
            res.status(400).json({ message: 'Only UNPAID transactions can be edited' });
            return;
        }

        const updatedTransaction = await prisma.transaction.update({
            where: { id },
            data: {
                clientId,
                amount,
                balanceDue: amount, // Reset balance due if amount changes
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
export const recordPayment = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { amount, method, description } = req.body; // paymentAmount

        if (!amount || Number(amount) <= 0) {
            res.status(400).json({ message: 'Invalid payment amount' });
            return;
        }

        const transaction = await prisma.transaction.findUnique({ where: { id } });

        if (!transaction) {
            res.status(404).json({ message: 'Transaction not found' });
            return;
        }

        const currentBalance = Number(transaction.balanceDue);
        const paymentAmount = Number(amount);

        if (paymentAmount > currentBalance) {
            res.status(400).json({
                message: `Payment amount (${paymentAmount}) exceeds balance due (${currentBalance})`
            });
            return;
        }

        const result = await prisma.$transaction(async (prisma) => {
            // 1. Create Ledger Entry
            const ledgerEntry = await prisma.ledger.create({
                data: {
                    clientId: transaction.clientId,
                    description: description || `[Payment] For ${transaction.description || 'Transaction'}`,
                    amount: paymentAmount,
                    type: 'CREDIT',
                    status: 'ALLOCATED',
                    unallocatedAmount: 0,
                    transactionDate: new Date()
                }
            });

            // 2. Create Allocation
            await prisma.transactionAllocation.create({
                data: {
                    transactionId: transaction.id,
                    ledgerId: ledgerEntry.id,
                    amount: paymentAmount
                }
            });

            // 3. Update Transaction
            const newAmountPaid = Number(transaction.amountPaid) + paymentAmount;
            const newBalance = Number(transaction.balanceDue) - paymentAmount;

            let newStatus = transaction.status;
            if (newBalance === 0) {
                newStatus = 'PAID';
            } else {
                newStatus = 'PARTIAL';
            }

            const updatedTransaction = await prisma.transaction.update({
                where: { id },
                data: {
                    status: newStatus,
                    amountPaid: newAmountPaid,
                    balanceDue: newBalance
                }
            });

            return updatedTransaction;
        });

        res.json(result);

    } catch (error) {
        console.error('Error recording payment:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};
