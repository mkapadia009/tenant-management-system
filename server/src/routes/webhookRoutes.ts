import { Router } from 'express';
import { handleExternalTransaction } from '../controllers/webhookController';

const router = Router();

router.post('/transactions', handleExternalTransaction);

export default router;
