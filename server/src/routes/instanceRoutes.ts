import express from 'express';
import { getInstances, createInstance, assignInstance, updateInstanceStatus, updateInstance } from '../controllers/instanceController';
import { authenticateToken, requireRole } from '../middleware/authMiddleware';

const router = express.Router();

router.use(authenticateToken);

router.get('/', getInstances);
router.post('/', requireRole('ADMIN'), createInstance);
router.put('/:id', requireRole('ADMIN'), updateInstance); // Generic update
router.put('/:id/assign', requireRole('ADMIN'), assignInstance);
router.put('/:id/status', requireRole('DEVOPS'), updateInstanceStatus); // DevOps can update status

export default router;
