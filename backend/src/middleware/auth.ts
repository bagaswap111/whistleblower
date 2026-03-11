import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user?: { id: string; role: string; type: 'user' | 'government' };
}

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

export const authenticateUser = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token required' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; role: string; type: 'user' | 'government' };
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export const authenticateGovernment = (req: AuthRequest, res: Response, next: NextFunction) => {
  authenticateUser(req, res, () => {
    if (req.user?.type !== 'government') {
      return res.status(403).json({ error: 'Government access only' });
    }
    next();
  });
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  authenticateGovernment(req, res, () => {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    next();
  });
};
