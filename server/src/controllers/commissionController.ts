import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { syncSaasConfig } from '../utils/externalSync';

const prisma = new PrismaClient();

export const upsertConfig = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params; // Client ID
        const {
            model,
            type,
            flatRate,
            triggerThreshold,
            slabs
        } = req.body;
        console.log('Upserting config for:', id, req.body);

        // Validation logic can go here (e.g., check slab ranges)

        // Transaction to ensure atomicity
        const result = await prisma.$transaction(async (tx) => {
            console.log('Starting transaction');
            // Check if config exists
            const existing = await tx.commissionConfig.findUnique({
                where: { clientId: id }
            });

            console.log('Existing config:', existing);

            if (existing) {
                // Delete existing slabs if any
                await tx.commissionSlab.deleteMany({
                    where: { configId: existing.id }
                });

                // Update config
                return await tx.commissionConfig.update({
                    where: { clientId: id },
                    data: {
                        model,
                        type,
                        flatRate: flatRate ? flatRate : null,
                        triggerThreshold: triggerThreshold ? triggerThreshold : null,
                        slabs: {
                            create: slabs ? slabs.map((s: any) => ({
                                minAmount: s.minAmount,
                                maxAmount: s.maxAmount,
                                value: s.value
                            })) : []
                        }
                    },
                    include: { slabs: true }
                });
            } else {
                // Create new
                return await tx.commissionConfig.create({
                    data: {
                        clientId: id,
                        model,
                        type,
                        flatRate: flatRate ? flatRate : null,
                        triggerThreshold: triggerThreshold ? triggerThreshold : null,
                        slabs: {
                            create: slabs ? slabs.map((s: any) => ({
                                minAmount: s.minAmount,
                                maxAmount: s.maxAmount,
                                value: s.value
                            })) : []
                        }
                    },
                    include: { slabs: true }
                });
            }
        });



        // Trigger Sync
        syncSaasConfig(id).catch(err => console.error('[CommissionSync] Error:', err));

        res.json(result);
    } catch (error) {
        console.error('Error upserting commission config:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};

export const getConfig = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params; // Client ID
        const config = await prisma.commissionConfig.findUnique({
            where: { clientId: id },
            include: { slabs: { orderBy: { minAmount: 'asc' } } }
        });
        res.json(config);
    } catch (error) {
        console.error('Error fetching commission config:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};
