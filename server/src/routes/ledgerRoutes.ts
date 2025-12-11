import express from 'express';
import { getLedger, createTransaction } from '../controllers/ledgerController';
import { authenticateToken, requireRole } from '../middleware/authMiddleware';

const router = express.Router();

router.use(authenticateToken);

router.get('/', getLedger);
router.post('/', requireRole('ADMIN'), createTransaction); // Only admin (or automated system) create transactions manualy

export default router;
