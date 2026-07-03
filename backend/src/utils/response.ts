import { Response } from 'express';

interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: any;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

/**
 * Send a success response back to the client
 */
export function sendSuccess<T>(
  res: Response,
  data?: T,
  message: string = 'Success',
  statusCode: number = 200,
  meta?: ApiResponse['meta']
): void {
  const response: ApiResponse<T> = {
    success: true,
    message,
    data,
  };
  if (meta) response.meta = meta;
  res.status(statusCode).json(response);
}

/**
 * Send an error response back to the client
 * Shows detailed error info only in development mode
 */
export function sendError(
  res: Response,
  message: string = 'Something went wrong',
  statusCode: number = 500,
  error?: any
): void {
  const response: ApiResponse = {
    success: false,
    message,
    error: process.env.NODE_ENV === 'development' ? error : undefined,
  };
  res.status(statusCode).json(response);
}

/**
 * Send paginated results with metadata
 */
export function sendPaginated<T>(
  res: Response,
  data: T[],
  total: number,
  page: number,
  limit: number,
  message: string = 'Success'
): void {
  const totalPages = Math.ceil(total / limit);
  sendSuccess(res, data, message, 200, {
    page,
    limit,
    total,
    totalPages,
  });
}
