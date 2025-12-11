
import { PrismaClient } from '@prisma/client';
import { syncSaasConfig } from '../src/utils/externalSync';

const prisma = new PrismaClient();

async function verifySync() {
    console.log('Starting verification of SaaS Config Sync...');

    try {
        // 1. Get Admin User
        const admin = await prisma.user.findFirst({ where: { email: 'admin@example.com' } });
        if (!admin) throw new Error('Admin user not found');

        // 2. Get the Client with Custom URL
        const client = await prisma.client.findFirst({
            where: { name: 'CapitalRoute Ventures' },
            include: { subscriptions: true }
        });
        if (!client) throw new Error('CapitalRoute Ventures client not found');

        console.log(`Found Client: ${client.name}`);
        console.log(`External API URL: ${client.externalApiUrl}`);

        if (!client.externalApiUrl) {
            console.error('ERROR: client.externalApiUrl is missing!');
        }

        // 3. Trigger Sync
        console.log('Triggering Sync...');
        await syncSaasConfig(client.id, admin.id);
        console.log('Sync triggered.');

        // 4. Verify Audit Log
        const latestLog = await prisma.auditLog.findFirst({
            where: {
                entity: 'Client',
                entityId: client.id,
                action: { in: ['TMS_SYNC_SUCCESS', 'TMS_SYNC_FAILED'] }
            },
            orderBy: { timestamp: 'desc' },
            take: 1
        });

        if (latestLog) {
            console.log('Latest Audit Log Entry:');
            console.log(`Action: ${latestLog.action}`);
            console.log(`Details:`, JSON.stringify(latestLog.details, null, 2));
        } else {
            console.warn('No Audit Log entry found for sync operation.');
        }

    } catch (error) {
        console.error('Verification Script Failed:', error);
    } finally {
        await prisma.$disconnect();
    }
}

verifySync();
