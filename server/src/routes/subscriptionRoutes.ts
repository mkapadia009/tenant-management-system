import express from 'express';
import {
    getPlans, createPlan, updatePlan, deletePlan,
    getAddons, createAddon, updateAddon, deleteAddon
} from '../controllers/subscriptionController';
import { authenticateToken, requireRole } from '../middleware/authMiddleware';

const router = express.Router();

router.use(authenticateToken);

router.get('/plans', getPlans);
router.post('/plans', requireRole('ADMIN'), createPlan);
router.put('/plans/:id', requireRole('ADMIN'), updatePlan);
router.delete('/plans/:id', requireRole('ADMIN'), deletePlan);

router.get('/addons', getAddons);
router.post('/addons', requireRole('ADMIN'), createAddon);
router.put('/addons/:id', requireRole('ADMIN'), updateAddon);
router.delete('/addons/:id', requireRole('ADMIN'), deleteAddon);

export default router;
