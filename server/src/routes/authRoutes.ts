import express from 'express';
import { login, register } from '../controllers/authController';

const router = express.Router();

router.post('/login', login);
router.post('/register', register);

import { authenticateToken } from '../middleware/authMiddleware';
import { logout } from '../controllers/authController';
router.post('/logout', authenticateToken, logout);

export default router;
