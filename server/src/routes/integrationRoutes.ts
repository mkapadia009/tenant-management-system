import express from 'express';
import { getTenantTransactions } from '../controllers/integrationController';

const router = express.Router();

router.get('/transactions', getTenantTransactions);

export default router;
