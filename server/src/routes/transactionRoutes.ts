import express from 'express';
import { createTransaction, getTransactions, updateTransactionStatus, deleteTransaction, updateTransaction } from '../controllers/transactionController';
import { authenticateToken, requireRole } from '../middleware/authMiddleware';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// List transactions (Admin or Client? Assuming Admin for now based on "admin on this platform will record")
// But clients might want to see them.
// Let's allow both but filtering logic is in controller.
router.get('/', getTransactions);

// Create transaction (Admin only)
router.post('/', requireRole('ADMIN'), createTransaction);

// Update status (Admin only)
router.put('/:id/status', requireRole('ADMIN'), updateTransactionStatus);

// Edit Transaction (Draft only)
router.put('/:id', requireRole('ADMIN'), updateTransaction);

// Delete Transaction (Draft only)
router.delete('/:id', requireRole('ADMIN'), deleteTransaction);

export default router;
