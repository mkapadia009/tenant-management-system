
import { PrismaClient } from '@prisma/client';
import { syncSaasConfig } from '../src/utils/externalSync';

const prisma = new PrismaClient();

async function debugManan() {
    console.log('Searching for client "Manan"...');
    const client = await prisma.client.findFirst({
        where: { name: { contains: 'Manan', mode: 'insensitive' } }
    });

    if (!client) {
        console.error('Client "Manan" not found.');
        return;
    }

    console.log('Client found:', client.name, client.id);
    console.log('External API URL:', client.externalApiUrl);

    console.log('\n--- Triggering Sync Manually ---');
    await syncSaasConfig(client.id);

    console.log('\n--- Fetching Audit Logs ---');
    const logs = await prisma.auditLog.findMany({
        where: { entityId: client.id },
        orderBy: { timestamp: 'desc' },
        take: 3
    });

    logs.forEach(log => {
        console.log(`\n[${log.timestamp.toISOString()}] ${log.action}`);
        console.dir(log.details, { depth: null });
    });
}

debugManan()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
