import request from 'supertest';
import { PrismaClient } from '@prisma/client';

const API_URL = 'http://localhost:3001/api';
const prisma = new PrismaClient();

describe('Webhook External IDs Tests', () => {
    let adminToken: string;
    let clientId: string;
    let webhookSecret: string;

    beforeAll(async () => {
        await prisma.$connect();

        // 1. Login to get token (if needed for setup, though webhooks use secret)
        const loginRes = await request(API_URL)
            .post('/auth/login')
            .send({
                email: 'admin@example.com',
                password: 'password123'
            });
        adminToken = loginRes.body.token;

        // 2. Create a Test Client with Webhook Secret
        webhookSecret = `test_secret_${Date.now()}`;
        const clientRes = await request(API_URL)
            .post('/clients')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                name: `Webhook ID Test Client ${Date.now()}`,
                email: `webhooktest-${Date.now()}@example.com`,
                webhookSecret: webhookSecret  // Manually ensure this is set if API supports it
            });

        clientId = clientRes.body.id;

        // Ensure webhookSecret is set directly in DB if the API didn't set it
        await prisma.client.update({
            where: { id: clientId },
            data: { webhookSecret }
        });
    });

    afterAll(async () => {
        await prisma.$disconnect();
    });

    test('Webhook Capture Payment/Transaction IDs (Charge)', async () => {
        const orderId = `ord_${Date.now()}`;
        const paymentId = `pay_${Date.now()}`;
        const transactionId = `txn_${Date.now()}`;

        const payload = {
            tenant_id: clientId,
            amount: 1000,
            order_id: orderId,
            payment_id: paymentId,
            transaction_id: transactionId,
            percentage: 10,
            type: 'CHARGE'
        };

        const res = await request(API_URL)
            .post('/webhooks/transactions')
            .set('x-webhook-secret', webhookSecret)
            .send(payload);

        expect(res.status).toBe(200);
        expect(res.body.status).toBe('success');

        // Verify Database
        const tx = await prisma.transaction.findUnique({
            where: { externalId: orderId }
        });

        expect(tx).toBeDefined();
        expect(tx?.paymentId).toBe(paymentId);
        expect(tx?.providerTransactionId).toBe(transactionId);
        expect(tx?.amount.toString()).toBe('100'); // 10% of 1000
    });

    test('Filter Transactions by Payment ID', async () => {
        // Create a transaction via webhook first (reusing similar logic)
        const uniqueSuffix = Date.now();
        const orderId = `ord_filter_${uniqueSuffix}`;
        const paymentId = `pay_filter_${uniqueSuffix}`;
        const transactionId = `txn_filter_${uniqueSuffix}`;

        await request(API_URL)
            .post('/webhooks/transactions')
            .set('x-webhook-secret', webhookSecret)
            .send({
                tenant_id: clientId,
                amount: 500,
                order_id: orderId,
                payment_id: paymentId,
                transaction_id: transactionId,
                percentage: 5, // 25
                type: 'CHARGE'
            });

        // Filter by Payment ID
        const res = await request(API_URL)
            .get(`/transactions?paymentId=${paymentId}`)
            .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(200);
        expect(res.body.length).toBe(1);
        expect(res.body[0].paymentId).toBe(paymentId);
        expect(res.body[0].externalId).toBe(orderId);
    });

    test('Filter Transactions by Provider Transaction ID', async () => {
        const uniqueSuffix = Date.now() + 1;
        const orderId = `ord_filter_txn_${uniqueSuffix}`;
        const paymentId = `pay_filter_txn_${uniqueSuffix}`;
        const transactionId = `txn_filter_txn_${uniqueSuffix}`;

        await request(API_URL)
            .post('/webhooks/transactions')
            .set('x-webhook-secret', webhookSecret)
            .send({
                tenant_id: clientId,
                amount: 800,
                order_id: orderId,
                payment_id: paymentId,
                transaction_id: transactionId,
                percentage: 5,
                type: 'CHARGE'
            });

        // Filter by Provider Transaction ID
        const res = await request(API_URL)
            .get(`/transactions?providerTransactionId=${transactionId}`)
            .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(200);
        expect(res.body.length).toBe(1);
        expect(res.body[0].providerTransactionId).toBe(transactionId);
    });
});
