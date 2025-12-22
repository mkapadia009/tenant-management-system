import { Request, Response } from 'express';
import { processPayment } from '../services/reconciliationService';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const recordClientPayment = async (req: Request, res: Response): Promise<void> => {
    try {
        const { clientId } = req.params;
        const { amount, method, description } = req.body;

        if (!amount || isNaN(amount) || amount <= 0) {
            res.status(400).json({ message: 'Invalid payment amount' });
            return;
        }

        // Validate client exists
        const client = await prisma.client.findUnique({ where: { id: clientId } });
        if (!client) {
            res.status(404).json({ message: 'Client not found' });
            return;
        }

        // Run FIFO Reconciliation
        const result = await processPayment(
            clientId,
            Number(amount),
            description || 'Manual Admin Payment'
        );

        res.status(201).json({
            message: 'Payment recorded and reconciled',
            data: result
        });

    } catch (error) {
        console.error('Error recording payment:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};


export const getClientLedger = async (req: Request, res: Response): Promise<void> => {
    try {
        const { clientId } = req.params;

        const ledger = await prisma.ledger.findMany({
            where: { clientId },
            orderBy: { createdAt: 'desc' },
            include: {
                allocations: {
                    include: {
                        transaction: {
                            select: {
                                description: true,
                                transactionDate: true
                            }
                        }
                    }
                }
            }
        });

        res.json(ledger);
    } catch (error) {
        console.error('Error fetching ledger:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};

export const getGlobalLedger = async (req: Request, res: Response): Promise<void> => {
    try {
        const ledger = await prisma.ledger.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                client: {
                    select: {
                        name: true,
                        companyName: true
                    }
                },
                allocations: {
                    include: {
                        transaction: {
                            select: {
                                description: true,
                                transactionDate: true
                            }
                        }
                    }
                }
            }
        });

        res.json(ledger);
    } catch (error) {
        console.error('Error fetching global ledger:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};
