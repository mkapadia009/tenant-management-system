import express from 'express';
import { getDashboardMetrics, getAuditLogs } from '../controllers/dashboardController';
import { authenticateToken, requireRole } from '../middleware/authMiddleware';

const router = express.Router();

router.use(authenticateToken);

router.get('/', requireRole('ADMIN'), getDashboardMetrics);
router.get('/audit-logs', requireRole('ADMIN'), getAuditLogs);

export default router;
