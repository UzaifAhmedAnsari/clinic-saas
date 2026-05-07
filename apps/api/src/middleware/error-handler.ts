import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { ApiError } from '../utils/api-error.js';

export const notFound: ErrorRequestHandler = (error, _req, res, next) => {
  next(error);
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    return res.status(400).json({ success: false, message: 'Validation failed', code: 'VALIDATION_ERROR', details: error.flatten() });
  }
  if (error instanceof ApiError) {
    return res.status(error.statusCode).json({ success: false, message: error.message, code: error.code, details: error.details ?? {} });
  }
  console.error(error);
  return res.status(500).json({ success: false, message: 'Unexpected server error', code: 'INTERNAL_SERVER_ERROR', details: {} });
};
