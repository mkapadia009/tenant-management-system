import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'crypto';

const prisma = new PrismaClient();

// Helper to generate secure keys
const generateKey = (prefix: string) => `${prefix}_${randomBytes(24).toString('hex')}`;

export const getClients = async (req: Request, res: Response): Promise<void> => {
    console.log('getClients called');
    try {
        const clients = await prisma.client.findMany({
            include: {
                _count: {
                    select: { customers: true, subscriptions: true, instances: true }
                }
            }
        });
        // Mask keys in list view
        const safeClients = clients.map(c => ({
            ...c,
            externalApiKey: c.externalApiKey ? `${c.externalApiKey.substring(0, 8)}...` : null,
            webhookSecret: c.webhookSecret ? `${c.webhookSecret.substring(0, 8)}...` : null,
        }));
        res.json(safeClients);
    } catch (error) {
        console.error('Error fetching clients:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};

export const getClient = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const client = await prisma.client.findUnique({
            where: { id },
            include: {
                customers: true,
                subscriptions: {
                    include: { plan: true },
                    orderBy: { createdAt: 'desc' },
                },
                addons: {
                    include: { addon: true }
                },
                instances: true,
                ledger: {
                    orderBy: { transactionDate: 'desc' },
                    take: 50
                },
                transactions: {
                    orderBy: { transactionDate: 'desc' },
                    take: 10
                }
            }
        });

        if (!client) {
            res.status(404).json({ message: 'Client not found' });
            return;
        }

        // Fetch audit logs separately since there is no FK relation
        const auditLogs = await prisma.auditLog.findMany({
            where: {
                entity: 'Client',
                entityId: id
            },
            orderBy: { timestamp: 'desc' },
            take: 20
        });

        // Do NOT mask keys here - the details page needs to show them (usually behind a toggle in FE)
        // Or send them masked and have a separate reveal endpoint? 
        // For MVP/Admin dashboard, sending them to the frontend is acceptable as long as FE handles masking.
        res.json({ ...client, auditLogs });
    } catch (error) {
        console.error('Error fetching client:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};

export const createClient = async (req: Request, res: Response): Promise<void> => {
    try {
        const {
            name, email, phone, address, taxId,
            companyName, logo, externalApiUrl,
            subscriptionPlanId,
            commissionType, commissionRate, commissionModel,
            commissionFlatRate, commissionTriggerThreshold
        } = req.body;

        const safeFlatRate = commissionFlatRate && commissionFlatRate !== '' ? commissionFlatRate : null;
        const safeTriggerThreshold = commissionTriggerThreshold && commissionTriggerThreshold !== '' ? commissionTriggerThreshold : null;

        // Generate Keys
        const externalApiKey = generateKey('sk_test');
        const webhookSecret = generateKey('whsec');

        const result = await prisma.$transaction(async (prisma) => {
            // 1. Create Client
            const newClient = await prisma.client.create({
                data: {
                    name,
                    email,
                    phone,
                    address,
                    taxId,
                    companyName,
                    logo,
                    externalApiUrl,
                    // externalApiKey is now manually set
                    webhookSecret
                }
            });


            // 2. Create Commission Configuration if provided
            if (commissionModel && commissionType) {
                await prisma.commissionConfig.create({
                    data: {
                        clientId: newClient.id,
                        model: commissionModel,
                        type: commissionType,
                        flatRate: safeFlatRate,
                        triggerThreshold: safeTriggerThreshold
                    }
                });
            }

            // 3. Create Subscription if plan selected
            if (subscriptionPlanId) {
                const plan = await prisma.subscriptionPlan.findUnique({ where: { id: subscriptionPlanId } });
                let endDate = new Date();
                if (plan) {
                    if (plan.interval === 'MONTHLY') endDate.setMonth(endDate.getMonth() + 1);
                    else if (plan.interval === 'YEARLY') endDate.setFullYear(endDate.getFullYear() + 1);
                }

                await prisma.clientSubscription.create({
                    data: {
                        clientId: newClient.id,
                        planId: subscriptionPlanId,
                        startDate: new Date(),
                        endDate: plan ? endDate : null,
                        status: 'ACTIVE'
                    }
                });
            }

            return newClient;
        });

        res.status(201).json(result);
    } catch (error) {
        console.error('Error creating client:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};

export const addSubscription = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params; // Client ID
        const { planId, startDate, endDate, status } = req.body;

        const subscription = await prisma.clientSubscription.create({
            data: {
                clientId: id,
                planId,
                startDate: new Date(startDate),
                endDate: endDate ? new Date(endDate) : null,
                status: status || 'ACTIVE'
            }
        });
        // Trigger Sync
        syncSaasConfig(id).catch(err => console.error('[AddSub] Sync Error:', err));

        res.status(201).json(subscription);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const addAddon = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params; // Client ID
        const { addonId, startDate, endDate, status } = req.body;

        const clientAddon = await prisma.clientAddon.create({
            data: {
                clientId: id,
                addonId,
                startDate: new Date(startDate),
                endDate: endDate ? new Date(endDate) : null,
                status: status || 'ACTIVE'
            }
        });
        // Trigger Sync
        syncSaasConfig(id).catch(err => console.error('[AddAddon] Sync Error:', err));

        res.status(201).json(clientAddon);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const removeClientAddon = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id, addonId } = req.params; // Client ID, Addon (ClientAddon) ID

        // Check if it exists
        const clientAddon = await prisma.clientAddon.findUnique({
            where: { id: addonId }
        });

        if (!clientAddon) {
            res.status(404).json({ message: 'Addon assignment not found' });
            return;
        }

        // Delete it (or deactivate? User said remove, let's delete for clean sync)
        await prisma.clientAddon.delete({
            where: { id: addonId }
        });

        // Trigger Sync
        syncSaasConfig(id).catch(err => console.error('[RemoveAddon] Sync Error:', err));

        res.status(204).send();
    } catch (error) {
        console.error('Error removing addon:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};

export const removeClientSubscription = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id, subId } = req.params;

        const clientSub = await prisma.clientSubscription.findUnique({
            where: { id: subId }
        });

        if (!clientSub) {
            res.status(404).json({ message: 'Subscription not found' });
            return;
        }

        await prisma.clientSubscription.delete({
            where: { id: subId }
        });

        syncSaasConfig(id).catch(err => console.error('[RemoveSub] Sync Error:', err));

        res.status(204).send();
    } catch (error) {
        console.error('Error removing subscription:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};

import { syncSaasConfig } from '../utils/externalSync';

export const updateClient = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { name, email, phone, address, taxId, status, externalApiUrl, externalApiKey } = req.body;
        // Fetch current client to check for changes
        const currentClient = await prisma.client.findUnique({ where: { id } });

        const updatedClient = await prisma.client.update({
            where: { id },
            data: {
                name,
                email,
                phone,
                address,
                taxId,
                status,
                externalApiUrl,
                externalApiKey // Allow manual update
            }
        });

        // Determine Sync Mode
        if (status) {
            let syncMode: 'FULL' | 'STATUS_ONLY' = 'FULL';

            // If status actually changed, user requests: /store AND NOT /saas_config
            if (currentClient && currentClient.status !== status) {
                console.log(`[UpdateClient] Status changed from ${currentClient.status} to ${status}. Forcing STATUS_ONLY sync.`);
                syncMode = 'STATUS_ONLY';
            }

            // If status is present but didn't change (e.g. editing Name), we default to FULL (to sync Name etc).

            syncSaasConfig(updatedClient.id, undefined, syncMode)
                .catch(err => console.error('Background Sync Error:', err));
        }

        res.json(updatedClient);
    } catch (error) {
        console.error('Error updating client:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};

export const deleteClient = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        await prisma.client.delete({ where: { id } });
        res.status(204).send();
    } catch (error) {
        console.error('Error deleting client:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};

export const regenerateClientKeys = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        const webhookSecret = generateKey('whsec');

        const updatedClient = await prisma.client.update({
            where: { id },
            data: {
                webhookSecret
            }
        });

        // Log this action
        await prisma.auditLog.create({
            data: {
                action: 'WEBHOOK_SECRET_REGENERATED',
                entity: 'Client',
                entityId: id,
                userId: (req as any).user?.userId, // Use actual admin ID
                details: { message: 'Webhook secret regenerated' },
                timestamp: new Date()
            }
        });

        res.json({
            message: 'Webhook Secret regenerated successfully',
            webhookSecret: updatedClient.webhookSecret
        });
    } catch (error) {
        console.error('Error regenerating keys:', error);
        res.status(500).json({ message: 'Server error', error });
    }
};
