import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const logAudit = async (
    userId: string | undefined | null,
    action: string,
    entity: string,
    entityId: string | null,
    details: any,
    ipAddress?: string
) => {
    try {
        await prisma.auditLog.create({
            data: {
                userId: userId || null,
                action,
                entity,
                entityId,
                details: details ? details : {},
                ipAddress
            }
        });
    } catch (error) {
        console.error('Failed to create audit log', error);
    }
};
