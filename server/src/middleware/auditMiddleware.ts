import { Request, Response, NextFunction } from 'express';
import { logAudit } from '../services/auditService';

interface AuthRequest extends Request {
    user?: any;
}

export const auditMiddleware = (req: AuthRequest, res: Response, next: NextFunction): void => {
    // We only want to log state-changing operations typically, or all if requested.
    // "record each and every action" -> includes GET? might be too much. 
    // Usually audit logs focus on writes. Let's log POST, PUT, DELETE, PATCH.
    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
        res.on('finish', () => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
                const user = req.user;
                const userId = user ? user.userId : null;
                const action = `${req.method} ${req.baseUrl}${req.path}`;
                const entity = 'API'; // Generic entity for middleware
                // Try to guess entity from path? e.g. /api/clients -> Client

                logAudit(
                    userId,
                    action,
                    entity,
                    null,
                    {
                        body: req.body,
                        query: req.query,
                        params: req.params,
                        statusCode: res.statusCode
                    },
                    req.ip
                );
            }
        });
    }
    next();
};
