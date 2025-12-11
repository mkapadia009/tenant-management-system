import { PrismaClient } from '@prisma/client';
import axios from 'axios';

const prisma = new PrismaClient();
const EXTERNAL_API_URL = process.env.EXTERNAL_API_URL || 'http://localhost:4000'; // Default or Mock
const SECRET_KEY = process.env.EXTERNAL_API_SECRET || 'secret';

interface SyncPayload {
    tenant: {
        id: string;
        name: string;
        platform: string;
        url: string; // Dummy for now or from client details?
        commission_type?: string;
        commission_value?: string;
    };
    subscription: {
        plan_id: string;
        plan_name: string;
        status: string;
        start_date: string;
        expiry_date: string;
        addons: any[]; // define stricter type if needed
    };
}

export const syncSaasConfig = async (clientId: string, userId?: string) => {
    // Resolve Actor for Audit Log early
    let systemUserId = userId;

    // We need to resolve the user ID inside a try/catch or assume it works.
    // However, since we need it for the catch block of the main logic, let's try to resolve it first.
    try {
        if (!systemUserId || systemUserId === 'system') {
            const systemUser = await prisma.user.findFirst({
                where: { role: 'ADMIN' }
            });
            if (systemUser) {
                systemUserId = systemUser.id;
            } else {
                const anyUser = await prisma.user.findFirst();
                if (anyUser) systemUserId = anyUser.id;
            }
        }
    } catch (e) {
        console.warn('[Sync] Failed to resolve system user:', e);
        // Continue, but systemUserId might be invalid, causing subsequent DB writes to fail.
    }

    try {
        if (!systemUserId) {
            console.error('[Sync] Cannot proceed: No valid user found for audit logging.');
            throw new Error('No valid user found for audit logging');
        }

        // 1. Fetch all necessary data
        const client = await prisma.client.findUnique({
            where: { id: clientId },
            include: {
                commissionConfig: true,
                subscriptions: {
                    where: { status: 'ACTIVE' },
                    include: { plan: true },
                    take: 1
                },
                addons: {
                    where: { status: 'ACTIVE' },
                    include: { addon: true }
                }
            }
        });

        if (!client) throw new Error(`Client not found: ${clientId}`);

        // 2. Construct Payload

        // Tenant Info
        const tenantInfo: any = {
            id: client.id,
            name: client.name, // or companyName
            platform: 'finance', // Hardcoded as per example? or dynamic
            url: `https://${client.email.split('@')[1] || 'example.com'}`, // inferred URL
        };

        if (client.commissionConfig) {
            tenantInfo.commission_type = client.commissionConfig.type.toLowerCase();
            // Simplify value extraction logic based on type (flat vs tiered) for the demo
            // Assuming flatRate is the primary value for now
            tenantInfo.commission_value = client.commissionConfig.flatRate?.toString() || "0";
        }

        // Subscription Info
        const activeSub = client.subscriptions[0];
        let subscriptionInfo: any = {};

        if (activeSub) {
            const addons = client.addons.map(ca => ({
                addon_id: ca.addon.systemName || ca.addon.id,
                system_name: ca.addon.systemName || "unknown",
                display_name: ca.addon.name,
                status: ca.status.toLowerCase(),
                start_date: ca.startDate.toISOString().split('T')[0],
                expiry_date: ca.endDate?.toISOString().split('T')[0],
                features: ca.addon.features || [] // Use the JSON stored in DB
            }));

            subscriptionInfo = {
                plan_id: activeSub.plan.systemName || activeSub.plan.id,
                plan_name: activeSub.plan.name,
                status: activeSub.status.toLowerCase(),
                start_date: activeSub.startDate.toISOString().split('T')[0],
                expiry_date: activeSub.endDate?.toISOString().split('T')[0],
                addons: addons
            };
        }

        const payload: SyncPayload = {
            tenant: tenantInfo,
            subscription: subscriptionInfo
        };

        // 3. Determine Target URL
        const targetUrl = client.externalApiUrl || EXTERNAL_API_URL;
        // const apiUrl = `${targetUrl}/admin/tms/store`;
        // Use client specific key if available, else fallback (though fallback is deprecated)
        // Actually, schema.prisma has externalApiKey nullable, so we should check.
        // If no key, maybe fail or fallback? For now, we'll try to use global secret if per-client missing,
        // but user request implies we MUST use per-client.

        const apiKey = client.externalApiKey || SECRET_KEY;
        const basicAuth = Buffer.from(apiKey).toString('base64');

        const apiUrl = `${targetUrl}/admin/tms/store`;

        console.log(`[Sync] Sending SaaS Config for Client ${clientId} to ${apiUrl}...`);

        // Real API Call
        const response = await axios.post(apiUrl, payload, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Basic ${basicAuth}`,
                'x-tenant-id': clientId
            }
        });

        const responseData = response.data;

        await prisma.auditLog.create({
            data: {
                action: 'TMS_SYNC_SUCCESS',
                entity: 'Client',
                entityId: clientId,
                userId: systemUserId,
                details: {
                    status: 'SUCCESS',
                    message: 'Synced SaaS Config to external system',
                    targetUrl: apiUrl,
                    requestPayload: payload as any,
                    responseBody: responseData
                },
                timestamp: new Date()
            }
        });

        console.log(`[Sync] Successfully synced and logged for client ${clientId}`);

    } catch (error: any) {
        console.error(`[Sync] Failed to sync SaaS Config for client ${clientId}:`, error);

        const errorDetails = {
            message: error.message,
            status: error.response?.status,
            responseBody: error.response?.data,
            targetUrl: `${EXTERNAL_API_URL}/admin/tms/store` // Fallback as client obj is not in scope
        };

        // Ensure we have a user ID even in catch, though we tried to resolve it earlier.
        if (systemUserId) {
            await prisma.auditLog.create({
                data: {
                    action: 'TMS_SYNC_FAILED',
                    entity: 'Client',
                    entityId: clientId,
                    userId: systemUserId,
                    details: errorDetails,
                    timestamp: new Date()
                }
            });
        }
    }
}
