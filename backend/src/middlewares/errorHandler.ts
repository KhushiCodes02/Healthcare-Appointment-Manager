import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response';

// Global error handler middleware
// Catches unhandled errors and returns a consistent response
export function errorHandler(err: any, req: Request, res: Response, next: NextFunction): void {
  console.error('Unhandled Error:', err);

  // Prisma unique constraint violation
  if (err.code === 'P2002') {
    sendError(res, 'A record with this value already exists.', 409);
    return;
  }

  // Prisma record not found
  if (err.code === 'P2025') {
    sendError(res, 'Record not found.', 404);
    return;
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';

  sendError(res, message, statusCode, err);
}
