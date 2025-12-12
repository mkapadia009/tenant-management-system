
import { PrismaClient } from '@prisma/client';
import { syncSaasConfig } from '../utils/externalSync';

const prisma = new PrismaClient();

async function run() {
    console.log('--- Setting up "Morker Store 2" Test Data ---');

    // 1. Create or Update Client
    const clientEmail = 'admin@morkerstore2.com';
    let client = await prisma.client.findUnique({ where: { email: clientEmail } });

    if (!client) {
        client = await prisma.client.create({
            data: {
                name: "Morker Store 2",
                email: clientEmail,
                externalApiUrl: "http://www.123.com", // Payload URL
                externalApiKey: "test_key",
                status: "ACTIVE",
                taxId: "TNT-123"
            }
        });
        console.log('Created Client:', client.name);
    } else {
        client = await prisma.client.update({
            where: { id: client.id },
            data: {
                name: "Morker Store 2",
                externalApiUrl: "http://www.123.com",
                status: "ACTIVE"
            }
        });
        console.log('Updated Client:', client.name);
    }

    // 2. Configure Commission
    await prisma.commissionConfig.upsert({
        where: { clientId: client.id },
        create: {
            clientId: client.id,
            model: 'PER_TRANSACTION',
            type: 'FLAT_PERCENTAGE',
            flatRate: 10
        },
        update: {
            model: 'PER_TRANSACTION',
            type: 'FLAT_PERCENTAGE',
            flatRate: 10
        }
    });
    console.log('Configured Commission: 10%');

    // 3. Create Plan "Plan1" (012)
    let plan = await prisma.subscriptionPlan.findFirst({ where: { systemName: '012' } });
    if (!plan) {
        plan = await prisma.subscriptionPlan.create({
            data: {
                name: "Plan1",
                systemName: "012",
                price: 100,
                interval: "MONTHLY",
                isActive: true
            }
        });
        console.log('Created Plan: Plan1 (012)');
    } else {
        console.log('Found Plan: Plan1 (012)');
    }

    // 4. Create Addon "Users" (1) with Features
    let addon = await prisma.addon.findFirst({ where: { systemName: '1' } });
    const featuresJson = [
        {
            "feature_id": "103",
            "system_name": "invite_users",
            "display_name": "Invite User",
            "status": "active",
            "operations": [
                {
                    "name": "invite",
                    "limit": 5
                }
            ]
        }
    ];

    if (!addon) {
        addon = await prisma.addon.create({
            data: {
                name: "Users",
                systemName: "1",
                price: 10,
                isActive: true,
                features: featuresJson
            }
        });
        console.log('Created Addon: Users (1)');
    } else {
        // Update features to ensure match
        addon = await prisma.addon.update({
            where: { id: addon.id },
            data: { features: featuresJson }
        });
        console.log('Updated Addon Features');
    }

    // 5. Assign Subscription
    // Remove existing active subs to be clean
    await prisma.clientSubscription.deleteMany({ where: { clientId: client.id } });
    await prisma.clientSubscription.create({
        data: {
            clientId: client.id,
            planId: plan.id,
            startDate: new Date("2025-07-25"),
            endDate: new Date("2025-08-25"),
            status: "ACTIVE"
        }
    });
    console.log('Assigned Subscription: Plan1');

    // 6. Assign Addon
    await prisma.clientAddon.deleteMany({ where: { clientId: client.id } });
    await prisma.clientAddon.create({
        data: {
            clientId: client.id,
            addonId: addon.id,
            startDate: new Date("2025-07-12"),
            endDate: new Date("2025-08-12"),
            status: "ACTIVE"
        }
    });
    console.log('Assigned Addon: Users');

    // 7. Trigger Sync
    console.log('Triggering Sync...');
    // We import syncSaasConfig but need to handle internal call.
    // Since this is a script, we can just call it.
    await syncSaasConfig(client.id, 'system');

    console.log('Done! Please check the Audit Logs in the Dashboard for Client ID:', client.id);
}

run()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
