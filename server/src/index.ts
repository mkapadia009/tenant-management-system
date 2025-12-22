import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

import authRoutes from './routes/authRoutes';
import clientRoutes from './routes/clientRoutes';
import instanceRoutes from './routes/instanceRoutes';
import subscriptionRoutes from './routes/subscriptionRoutes';
import transactionRoutes from './routes/transactionRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import webhookRoutes from './routes/webhookRoutes';
import ledgerRoutes from './routes/ledgerRoutes';
import { auditMiddleware } from './middleware/auditMiddleware';

app.use(auditMiddleware as any); // Type assertion for now to avoid Request type mismatch

app.use('/api/auth', authRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/instances', instanceRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/ledger', ledgerRoutes);
import integrationRoutes from './routes/integrationRoutes';
app.use('/api/integration', integrationRoutes);

app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date() });
});

async function main() {
    try {
        await prisma.$connect();
        console.log('Connected to database');
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Failed to connect to database', error);
        process.exit(1);
    }
}

main();
