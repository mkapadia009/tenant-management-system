import express from 'express';
import { getGlobalLedger } from '../controllers/ledgerController';
import { authenticateToken, requireRole } from '../middleware/authMiddleware';

const router = express.Router();

router.use(authenticateToken);

// Get global ledger (Admin only)
router.get('/', requireRole('ADMIN'), getGlobalLedger);

export default router;
