import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function clearDatabase() {
    console.log('Starting database clearance...');

    try {
        // Delete in reverse dependency order to avoid Foreign Key constraints
        console.log('Deleting Allocations...');
        await prisma.transactionAllocation.deleteMany({});

        console.log('Deleting Ledger Entries...');
        await prisma.ledger.deleteMany({});

        console.log('Deleting Transactions...');
        await prisma.transaction.deleteMany({});

        console.log('Deleting Client Addons...');
        await prisma.clientAddon.deleteMany({});

        console.log('Deleting Client Subscriptions...');
        await prisma.clientSubscription.deleteMany({});

        console.log('Deleting Customers...');
        await prisma.customer.deleteMany({});

        console.log('Deleting Instances...');
        await prisma.instance.deleteMany({});

        console.log('Deleting Commission Configs...');
        // Cascade should handle slabs, but let's be safe if not configured
        await prisma.commissionSlab.deleteMany({});
        await prisma.commissionConfig.deleteMany({});

        console.log('Deleting Clients...');
        await prisma.client.deleteMany({});

        console.log('Deleting System Definitions (Plans, Addons)...');
        await prisma.addon.deleteMany({});
        await prisma.subscriptionPlan.deleteMany({});

        console.log('Deleting Audit Logs...');
        await prisma.auditLog.deleteMany({});

        console.log('Deleting Users...');
        await prisma.user.deleteMany({});

        console.log('Database cleared.');

        // Re-create Default Admin
        console.log('Re-creating Default Admin...');
        const hashedPassword = await bcrypt.hash('password123', 10);
        await prisma.user.create({
            data: {
                name: 'Admin User',
                email: 'admin@example.com',
                password: hashedPassword,
                role: 'ADMIN'
            }
        });

        console.log('Default Admin created: admin@example.com / password123');

    } catch (error) {
        console.error('Error clearing database:', error);
    } finally {
        await prisma.$disconnect();
    }
}

clearDatabase();
