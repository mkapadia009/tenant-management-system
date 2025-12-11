import axios from 'axios';
import { Client, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const syncClientStatus = async (client: Client) => {
    const EXTERNAL_API_URL = process.env.EXTERNAL_TMS_API_URL;
    const SECRET_KEY = process.env.TMS_SECRET_KEY;

    if (!EXTERNAL_API_URL || !SECRET_KEY) {
        console.warn('TMS Sync Skipped: Missing Environment Variables');
        return;
    }

    const payload = {
        tenant_contact: client.email,
        tenant_status: client.status.toLowerCase()
    };

    try {
        console.log(`Syncing client ${client.id} status to TMS...`);
        await axios.post(EXTERNAL_API_URL, payload, {
            headers: {
                'Authorization': `Basic ${SECRET_KEY}`,
                'x-tenant-id': client.id,
                'Content-Type': 'application/json'
            }
        });
        console.log(`Successfully synced client ${client.id} status.`);

        await prisma.auditLog.create({
            data: {
                action: 'TMS_SYNC_SUCCESS',
                entity: 'CLIENT',
                entityId: client.id,
                details: { status: client.status, payload }
            }
        });

    } catch (error: any) {
        console.error('Failed to sync client status to TMS:', error.message);

        await prisma.auditLog.create({
            data: {
                action: 'TMS_SYNC_FAILED',
                entity: 'CLIENT',
                entityId: client.id,
                details: { error: error.message, payload }
            }
        });
        // We do not re-throw, so as not to block the main client update flow
    }
};
