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

export const syncSaasConfig = async (clientId: string, userId?: string, syncMode: 'FULL' | 'STATUS_ONLY' = 'FULL') => {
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

    let payload: any = null;

    try {
        if (!systemUserId) {
            console.warn('[Sync] No system user found. Audit log will have no user.');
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
            platform: 'e-commerce', // Updated to match user sample
            url: client.externalApiUrl || `https://${client.email.split('@')[1] || 'example.com'}`,
        };

        if (client.commissionConfig) {
            // Map FLAT_PERCENTAGE -> percentage, FLAT_FEE -> fee
            const typeParts = client.commissionConfig.type.toLowerCase().split('_');
            tenantInfo.commission_type = typeParts[typeParts.length - 1];
            tenantInfo.commission_value = client.commissionConfig.flatRate?.toString() || "0";
        }

        // Subscription Info
        const activeSub = client.subscriptions[0];
        let subscriptionInfo: any = {};

        if (activeSub) {
            const addons = client.addons.map(ca => ({
                addon_id: ca.addon.systemName || ca.addon.id,
                system_name: ca.addon.systemName || "unknown", // Map systemName if available
                display_name: ca.addon.name,
                status: ca.status.toLowerCase(),
                start_date: ca.startDate.toISOString().split('T')[0],
                expiry_date: ca.endDate?.toISOString().split('T')[0],
                features: ca.addon.features || [] // Passthrough JSON features directly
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

        // Assign to outer scope variable
        payload = {
            tenant: tenantInfo,
            subscription: subscriptionInfo
        };

        // 3. Determine Target URL
        const targetUrl = client.externalApiUrl || EXTERNAL_API_URL;
        const apiKey = client.externalApiKey || SECRET_KEY;
        const basicAuth = `Basic ${apiKey}`;

        // --- REQUEST 1: /admin/tms/store (Tenant Contact & Status) ---
        const storeUrl = `${targetUrl}/admin/tms/store`;
        const storeHeaders = {
            'Content-Type': 'application/json',
            'Authorization': basicAuth,
            'x-tenant-id': clientId
        };

        const storePayload = {
            tenant_contact: client.phone || client.email,
            tenant_status: client.status.toLowerCase()
        };

        console.log(`[Sync] Calling Store Endpoint: ${storeUrl}`);
        try {
            await axios.post(storeUrl, storePayload, { headers: storeHeaders });
            // Log Store Success
            await prisma.auditLog.create({
                data: {
                    action: 'TMS_STORE_SYNC_SUCCESS',
                    entity: 'Client',
                    entityId: clientId,
                    userId: systemUserId || null,
                    details: {
                        targetUrl: storeUrl,
                        requestHeaders: storeHeaders,
                        requestPayload: storePayload, // Local var, fine
                        status: 'SUCCESS'
                    },
                    timestamp: new Date()
                }
            });
        } catch (error: any) {
            console.error('[Sync] Store Endpoint Failed:', error.message);
            await prisma.auditLog.create({
                data: {
                    action: 'TMS_STORE_SYNC_FAILED',
                    entity: 'Client',
                    entityId: clientId,
                    userId: systemUserId || null,
                    details: {
                        targetUrl: storeUrl,
                        requestHeaders: storeHeaders,
                        requestPayload: storePayload, // Local var, fine
                        error: error.message,
                        response: error.response?.data
                    },
                    timestamp: new Date()
                }
            });
        }

        // --- REQUEST 2: /admin/tms/saas_config (Detailed Config) ---
        if (syncMode === 'FULL') {
            const configUrl = `${targetUrl}/admin/tms/saas-config`;

            console.log(`[Sync] Calling Config Endpoint: ${configUrl}...`);
            const configHeaders = {
                'Content-Type': 'application/json',
                'Authorization': basicAuth,
                'x-tenant-id': clientId
            };

            const response = await axios.post(configUrl, payload, { headers: configHeaders });
            const responseData = response.data;

            await prisma.auditLog.create({
                data: {
                    action: 'TMS_CONFIG_SYNC_SUCCESS',
                    entity: 'Client',
                    entityId: clientId,
                    userId: systemUserId || null,
                    details: {
                        status: 'SUCCESS',
                        message: 'Synced SaaS Config to external system',
                        targetUrl: configUrl,
                        requestPayload: payload,
                        requestHeaders: configHeaders,
                        responseBody: responseData
                    },
                    timestamp: new Date()
                }
            });
        } else {
            console.log(`[Sync] Skipping Config Endpoint (Mode: ${syncMode})`);
        }

        console.log(`[Sync] Successfully synced and logged for client ${clientId}`);

    } catch (error: any) {
        console.error(`[Sync] Failed to sync SaaS Config for client ${clientId}:`, error);

        const errorDetails = {
            message: error.message,
            status: error.response?.status,
            responseBody: error.response?.data,
            targetUrl: error.config?.url || `${EXTERNAL_API_URL}/admin/tms/store`,
            requestHeaders: error.config?.headers,
            requestPayload: payload
        };

        await prisma.auditLog.create({
            data: {
                action: 'TMS_SYNC_FAILED',
                entity: 'Client',
                entityId: clientId,
                userId: systemUserId || null,
                details: errorDetails,
                timestamp: new Date()
            }
        });
    }
}
