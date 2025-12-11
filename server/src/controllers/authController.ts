import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

export const login = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;
        const user = await prisma.user.findUnique({ where: { email } });

        if (!user) {
            res.status(401).json({ message: 'Invalid credentials' });
            return;
        }

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
            res.status(401).json({ message: 'Invalid credentials' });
            return;
        }

        const token = jwt.sign(
            { userId: user.id, role: user.role },
            process.env.JWT_SECRET || 'secret',
            { expiresIn: '1d' }
        );

        res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const register = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password, name } = req.body;
        const existingUser = await prisma.user.findUnique({ where: { email } });

        if (existingUser) {
            res.status(400).json({ message: 'User already exists' });
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                name,
                role: 'USER' // Default role
            },
        });

        const token = jwt.sign(
            { userId: user.id, role: user.role },
            process.env.JWT_SECRET || 'secret',
            { expiresIn: '1d' }
        );

        res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
    try {
        const { reason } = req.body; // e.g., 'IDLE_TIMEOUT', 'USER_INITIATED'
        // Audit log handled by middleware or explicit call?
        // Middleware logs "POST /api/auth/logout", but doesn't capture "reason" in details as clearly as we might want?
        // Actually middleware captures body, so it WILL capture { reason: ... }.
        // But let's add a specific audit log if we want to be sure, or lean on middleware.
        // The plan said "Call logAudit".

        // We need userId from req.user (added by authenticateToken middleware)
        const user = (req as any).user;
        const userId = user ? user.userId : null;

        // Middleware already logs the request start/finish. 
        // But maybe we want a specific "LOGOUT" action logged explicitly?
        // Middleware logs "POST /api/auth/logout". 
        // Let's rely on middleware for the API call log, BUT maybe we want a dedicated business event?
        // The middleware logs "API" entity. 
        // Let's log a specific "AUTH" entity event.

        if (userId) {
            const { logAudit } = require('../services/auditService');
            await logAudit(
                userId,
                'LOGOUT',
                'AUTH',
                userId, /// entityId = userId
                { reason },
                req.ip
            );
        }

        res.json({ message: 'Logged out successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};
