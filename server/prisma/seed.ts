// Import the sync function (Assuming you run seed via ts-node within the project context)
// If relative import fails due to ts-node execution path, we might need adjustments.
// For simplicity in this seed file (which is standalone), I'll mock the sync call by directly creating the log OR
// try to import. Let's try to import first.
import { syncSaasConfig } from '../src/utils/externalSync';
import * as bcrypt from 'bcrypt';
import { PrismaClient, Role, TransactionType, TransactionMethod } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding database...');

    // 1. Clear existing data (Order matters for foreign keys)
    const tables = [
        'AuditLog',
        'Transaction',
        'ClientAddon',
        'ClientSubscription',
        'Instance',
        'Ledger',
        'CommissionSlab',
        'CommissionConfig',
        'Customer',
        'Client',
        'Addon',
        'SubscriptionPlan',
        'User'
    ];

    console.log('Cleaning up old data...');
    for (const table of tables) {
        try {
            // @ts-ignore
            await prisma[table].deleteMany({});
        } catch (error) {
            console.warn(`Failed to clean table ${table}:`, error);
        }
    }

    // 2. Create Admin User
    const hashedPassword = await bcrypt.hash('password123', 10);
    const admin = await prisma.user.create({
        data: {
            email: 'admin@example.com',
            name: 'System Admin',
            password: hashedPassword,
            role: Role.ADMIN,
        },
    });
    console.log('Created Admin:', admin.email);

    // 3. Create Subscription Plans (Investment SaaS)
    const plansData = [
        {
            name: 'Launchpad',
            systemName: 'plan_launchpad_v1',
            price: 19999.00,
            description: 'For emerging syndicates and angel groups',
            isActive: true,
            currency: 'INR',
            interval: 'MONTHLY',
            features: [
                {
                    feature_id: "deal_limit",
                    system_name: "active_deals",
                    display_name: "Active Deals",
                    status: "active",
                    operations: [{ name: "create", limit: 5 }]
                },
                {
                    feature_id: "investor_limit",
                    system_name: "total_investors",
                    display_name: "Total Investors",
                    status: "active",
                    operations: [{ name: "onboard", limit: 100 }]
                }
            ]
        },
        {
            name: 'Growth',
            systemName: 'plan_growth_v1',
            price: 49999.00,
            description: 'For scaling VC funds and wealth managers',
            isActive: true,
            currency: 'INR',
            interval: 'MONTHLY',
            features: [
                {
                    feature_id: "deal_limit",
                    system_name: "active_deals",
                    display_name: "Active Deals",
                    status: "active",
                    operations: [{ name: "create", limit: 20 }]
                },
                {
                    feature_id: "investor_limit",
                    system_name: "total_investors",
                    display_name: "Total Investors",
                    status: "active",
                    operations: [{ name: "onboard", limit: 1000 }]
                }
            ]
        },
        {
            name: 'Institutional',
            systemName: 'plan_institutional_v1',
            price: 149999.00,
            description: 'For large PE firms and family offices',
            isActive: true,
            currency: 'INR',
            interval: 'MONTHLY',
            features: [
                {
                    feature_id: "deal_limit",
                    system_name: "active_deals",
                    display_name: "Active Deals",
                    status: "active",
                    operations: [{ name: "create", limit: 9999 }]
                },
                {
                    feature_id: "api_access",
                    system_name: "api_integration",
                    display_name: "API Access",
                    status: "active",
                    operations: [{ name: "requests", limit: 100000 }]
                }
            ]
        },
    ];

    const plans = [];
    for (const p of plansData) {
        const plan = await prisma.subscriptionPlan.create({ data: p });
        plans.push(plan);
    }
    console.log(`Created ${plans.length} Plans`);

    // 4. Create Addons (Investment SaaS)
    const addonsData = [
        {
            name: 'e-KYC Verification Module',
            systemName: 'addon_kyc_module',
            price: 4999.00,
            isActive: true,
            currency: 'INR',
            features: [
                {
                    feature_id: "kyc_check",
                    system_name: "kyc_api",
                    display_name: "KYC Checks",
                    status: "active",
                    operations: [{ name: "verify", limit: 500 }]
                }
            ]
        },
        {
            name: 'Tax Reporting Engine',
            systemName: 'addon_tax_report',
            price: 9999.00,
            isActive: true,
            currency: 'INR',
            features: [
                {
                    feature_id: "tax_reports",
                    system_name: "generate_report",
                    display_name: "Tax Reports",
                    status: "active",
                    operations: [{ name: "generate", limit: 50 }]
                }
            ]
        },
        {
            name: 'Portfolio Analytics Pro',
            systemName: 'addon_analytics_pro',
            price: 14999.00,
            isActive: true,
            currency: 'INR',
            features: [
                {
                    feature_id: "analytics",
                    system_name: "advanced_charts",
                    display_name: "Advanced Charts",
                    status: "active",
                    operations: [{ name: "view", limit: -1 }]
                }
            ]
        }
    ];

    const addons = [];
    for (const a of addonsData) {
        const addon = await prisma.addon.create({ data: a });
        addons.push(addon);
    }
    console.log(`Created ${addons.length} Addons`);

    // 5. Create Clients (Investment Firms)
    const clientsData = [
        {
            name: 'CapitalRoute Ventures',
            companyName: 'CapitalRoute Ventures LLP',
            email: 'ops@capitalroute.vc',
            phone: '+91 99887 76655',
            address: 'Fintech Hub, GIFT City, Gujarat',
            externalApiUrl: 'http://15.206.223.0:7000',
            status: 'ACTIVE',
        },
        {
            name: 'SafeHarbor Wealth',
            companyName: 'SafeHarbor Wealth Managers Pvt Ltd',
            email: 'admin@safeharbor.in',
            phone: '+91 98765 43210',
            address: 'Dalal Street, Mumbai, MH',
            status: 'ACTIVE',
        },
        {
            name: 'NextGen Fintech',
            companyName: 'NextGen Technologies',
            email: 'founders@nextgenfin.tech',
            phone: '+91 91234 56789',
            address: 'Cyber City, Gurgaon, HR',
            status: 'ACTIVE',
        },
        {
            name: 'BlueOcean Capital',
            companyName: 'BlueOcean Partners',
            email: 'invest@blueocean.cap',
            phone: '+91 90000 11111',
            address: 'Koramangala, Bangalore, KA',
            status: 'INACTIVE',
        },
        {
            name: 'Summit Family Office',
            companyName: 'Summit Trust',
            email: 'trustee@summitfamily.org',
            phone: '+91 88888 22222',
            address: 'Banjara Hills, Hyderabad, TS',
            status: 'ACTIVE',
        },
        {
            name: 'Aurora Angel Network',
            companyName: 'Aurora Angels',
            email: 'syndicate@aurora.net',
            phone: '+91 77777 33333',
            address: 'Whitefield, Bangalore, KA',
            status: 'ACTIVE',
        },
    ];

    for (const c of clientsData) {
        const client = await prisma.client.create({ data: c });
        console.log(`Created Client: ${client.name}`);

        if (client.status === 'ACTIVE') {
            // Assign Plan (Randomly)
            const plan = plans[Math.floor(Math.random() * plans.length)];
            const sub = await prisma.clientSubscription.create({
                data: {
                    clientId: client.id,
                    planId: plan.id,
                    startDate: new Date(),
                    endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)), // 1 month from now
                    status: 'ACTIVE',
                }
            });

            // Assign Instance(s) (Investment Platform Instances)
            await prisma.instance.create({
                data: {
                    clientId: client.id,
                    name: `${client.name.split(' ')[0].toLowerCase()}-invest-portal`,
                    status: 'RUNNING',
                    ipAddress: `10.0.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
                }
            });

            // Assign Addons (Randomly)
            if (Math.random() > 0.5) {
                const addon = addons[Math.floor(Math.random() * addons.length)];
                await prisma.clientAddon.create({
                    data: {
                        clientId: client.id,
                        addonId: addon.id,
                        startDate: new Date(),
                        endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)),
                        status: 'ACTIVE',
                    }
                });
            }

            // Ledger Entries (History)
            await prisma.ledger.create({
                data: {
                    clientId: client.id,
                    amount: 500000, // Large initial deposit for payouts
                    type: 'CREDIT',
                    description: 'Initial Escrow Deposit',
                    transactionDate: new Date(new Date().setDate(new Date().getDate() - 60)),
                }
            });

            await prisma.ledger.create({
                data: {
                    clientId: client.id,
                    amount: Number(plan.price),
                    type: 'DEBIT',
                    description: `Subscription Charge: ${plan.name} Plan (Oct)`,
                    transactionDate: new Date(new Date().setDate(new Date().getDate() - 30)),
                }
            });

            // Transaction Records
            await prisma.transaction.create({
                data: {
                    clientId: client.id,
                    amount: 500000,
                    type: TransactionType.PAYMENT,
                    method: TransactionMethod.ONLINE,
                    description: 'Initial Escrow Deposit',
                    status: 'CONFIRMED',
                    transactionDate: new Date(new Date().setDate(new Date().getDate() - 60)),
                }
            });

            // Simulated Commission Transaction
            await prisma.transaction.create({
                data: {
                    clientId: client.id,
                    amount: 25000, // Example Commission
                    type: TransactionType.CHARGE,
                    method: TransactionMethod.ONLINE,
                    description: 'Commission on Deal Closure: TechStart Series A',
                    status: 'CONFIRMED',
                    transactionDate: new Date(new Date().setDate(new Date().getDate() - 15)),
                    externalId: `ord_${Math.floor(Math.random() * 100000)}`,
                    metadata: {
                        deal_id: "deal_778899",
                        deal_name: "TechStart Series A",
                        raised_amount: 10000000,
                        commission_pct: 2.5
                    }
                }
            });

            // Trigger SaaS Config Sync (Simulated)
            console.log(`Triggering SaaS Config Sync for ${client.name}...`);
            await syncSaasConfig(client.id, admin.id);
        }
    }

    // 6. Create Audit Logs
    console.log('Seeding Audit Logs...');
    const auditLogs = [
        {
            action: 'USER_LOGIN',
            entity: 'User',
            entityId: admin.id,
            details: { email: admin.email, method: 'password' },
            ipAddress: '192.168.1.1',
            timestamp: new Date(new Date().setDate(new Date().getDate() - 5)),
            userId: admin.id
        },
        {
            action: 'CREATE_CLIENT',
            entity: 'Client',
            entityId: 'system',
            details: { name: 'CapitalRoute Ventures', status: 'ACTIVE' },
            ipAddress: '192.168.1.1',
            timestamp: new Date(new Date().setDate(new Date().getDate() - 20)),
            userId: admin.id
        },
        {
            action: 'WEBHOOK_RECEIVED',
            entity: 'Transaction',
            entityId: 'tx_webhook_123',
            details: { source: 'external_deal_platform', event: 'deal_closed' },
            ipAddress: '10.0.0.55',
            timestamp: new Date(new Date().setDate(new Date().getDate() - 15)),
            userId: admin.id
        },
        {
            action: 'TMS_SYNC_SUCCESS',
            entity: 'Client',
            entityId: 'external-api',
            details: { message: 'Synced SaaS Config', payload: { client: 'CapitalRoute' } },
            ipAddress: 'localhost',
            timestamp: new Date(),
            userId: admin.id
        }
    ];

    for (const log of auditLogs) {
        await prisma.auditLog.create({ data: log });
    }
    console.log(`Created ${auditLogs.length} Audit Logs`);

    console.log('Seeding completed.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
