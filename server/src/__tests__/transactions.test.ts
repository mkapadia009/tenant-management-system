import request from 'supertest';
import { PrismaClient } from '@prisma/client';

const API_URL = 'http://localhost:3001/api';
const prisma = new PrismaClient();

describe('Transactions Integration Tests', () => {
    let adminToken: string;
    let clientId: string;
    let transactionId: string;

    beforeAll(async () => {
        await prisma.$connect();

        // 1. Login as Admin
        const loginRes = await request(API_URL)
            .post('/auth/login')
            .send({
                email: 'admin@example.com',
                password: 'password123'
            });
        adminToken = loginRes.body.token;

        // 2. Create a Test Client
        const clientRes = await request(API_URL)
            .post('/clients')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                name: `Trans Test Client ${Date.now()}`,
                email: `transtest-${Date.now()}@example.com`,
                phone: '555-TRANS'
            });
        clientId = clientRes.body.id;
    });

    afterAll(async () => {
        await prisma.$disconnect();
    });

    test('Create UNPAID Transaction', async () => {
        const res = await request(API_URL)
            .post('/transactions')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                clientId,
                amount: 100.50,
                type: 'PAYMENT',
                method: 'BANK_TRANSFER',
                description: 'Initial Deposit'
            });

        expect(res.status).toBe(201);
        expect(res.body.status).toBe('UNPAID');
        // Handle decimal vs string potential issue
        expect(Number(res.body.amount)).toBe(100.50);
        transactionId = res.body.id;

        // Verify NO Ledger entry yet
        const ledger = await prisma.ledger.findFirst({
            where: {
                clientId,
                amount: 100.50
            }
        });
        expect(ledger).toBeNull();
    });

    test('List Transactions', async () => {
        const res = await request(API_URL)
            .get('/transactions')
            .set('Authorization', `Bearer ${adminToken}`); // Assuming auth required

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
        const tx = res.body.find((t: any) => t.id === transactionId);
        expect(tx).toBeDefined();
        expect(tx.status).toBe('UNPAID');
    });

    test('Update UNPAID Transaction', async () => {
        // Update amount
        const res = await request(API_URL)
            .put(`/transactions/${transactionId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                clientId,
                amount: 200.00,
                type: 'PAYMENT',
                method: 'CASH',
                description: 'Updated Deposit'
            });

        expect(res.status).toBe(200);
        expect(Number(res.body.amount)).toBe(200);
        expect(res.body.method).toBe('CASH');
    });

    test('Mark as PAID -> Creates Ledger Entry', async () => {
        const res = await request(API_URL)
            .put(`/transactions/${transactionId}/status`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ status: 'PAID' });

        expect(res.status).toBe(200);
        expect(res.body.status).toBe('PAID');

        // Verify Ledger Entry
        const ledger = await prisma.ledger.findFirst({
            where: {
                clientId,
                amount: 200.00, // Should use updated amount
                type: 'CREDIT' // PAYMENT maps to CREDIT
            }
        });
        expect(ledger).toBeDefined();
        expect(ledger?.description).toContain('[Payment]');
    });

    test('Cannot Update PAID Transaction', async () => {
        const res = await request(API_URL)
            .put(`/transactions/${transactionId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                clientId,
                amount: 500.00
            });

        expect(res.status).toBe(400);
    });

    test('Cannot Delete PAID Transaction', async () => {
        const res = await request(API_URL)
            .delete(`/transactions/${transactionId}`)
            .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(400);
        // Verify it still exists
        const tx = await prisma.transaction.findUnique({ where: { id: transactionId } });
        expect(tx).toBeDefined();
    });

    test('Cannot Cancel PAID Transaction', async () => {
        const res = await request(API_URL)
            .put(`/transactions/${transactionId}/status`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ status: 'CANCELLED' });

        expect(res.status).toBe(400); // Bad Request or similar
    });

    test('Cancel Transaction (UNPAID -> Cancelled)', async () => {
        // Create another draft
        const draftRes = await request(API_URL)
            .post('/transactions')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                clientId,
                amount: 50.00,
                type: 'CHARGE',
                method: 'OTHER',
                description: 'Mistake Charge'
            });
        const draftId = draftRes.body.id;

        // Cancel it
        const res = await request(API_URL)
            .put(`/transactions/${draftId}/status`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ status: 'CANCELLED' });

        expect(res.status).toBe(200);
        expect(res.body.status).toBe('CANCELLED');

        // Verify NO Ledger entry
        const ledger = await prisma.ledger.findFirst({
            where: {
                clientId,
                amount: 50.00
            }
        });
        expect(ledger).toBeNull();
    });

    test('Delete UNPAID Transaction', async () => {
        // Create a draft to delete
        const draftRes = await request(API_URL)
            .post('/transactions')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                clientId,
                amount: 75.00,
                type: 'DISCOUNT',
                method: 'ONLINE',
                description: 'To Delete'
            });
        const draftId = draftRes.body.id;

        const res = await request(API_URL)
            .delete(`/transactions/${draftId}`)
            .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(200);

        // Verify it's gone
        const tx = await prisma.transaction.findUnique({ where: { id: draftId } });
        expect(tx).toBeNull();
    });
});
