import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from './error.middleware';
import { JwtPayload } from '../types';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next(new AppError(401, 'No token provided'));
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    req.user = payload;
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired token'));
  }
}

export function requireHQ(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'hq') {
    return next(new AppError(403, 'HQ access required'));
  }
  next();
}

export function requireOutlet(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'outlet') {
    return next(new AppError(403, 'Outlet access required'));
  }
  next();
}
