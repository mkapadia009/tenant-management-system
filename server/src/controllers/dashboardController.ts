import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const getDashboardMetrics = async (req: Request, res: Response): Promise<void> => {
    try {
        const clientCount = await prisma.client.count();
        const instanceCount = await prisma.instance.count();
        const activeSubscriptions = await prisma.clientSubscription.count({ where: { status: 'ACTIVE' } });

        const revenueAgg = await prisma.ledger.aggregate({
            _sum: { amount: true },
            where: { type: 'CREDIT' }
        });

        const recentLogs = await prisma.auditLog.findMany({
            take: 5,
            orderBy: { timestamp: 'desc' },
            include: { user: { select: { name: true, email: true } } }
        });

        res.json({
            stats: {
                totalClients: clientCount,
                activeInstances: instanceCount,
                activeSubscriptions: activeSubscriptions,
                totalRevenue: revenueAgg._sum.amount || 0
            },
            recentActivity: recentLogs
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const getAuditLogs = async (req: Request, res: Response): Promise<void> => {
    try {
        const logs = await prisma.auditLog.findMany({
            orderBy: { timestamp: 'desc' },
            take: 100,
            include: { user: { select: { email: true, role: true } } }
        });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};
