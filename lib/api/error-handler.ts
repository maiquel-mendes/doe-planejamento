import type { NextApiRequest, NextApiResponse } from 'next';
import { BaseError } from '../errors/base-error';

// Define a generic API handler type
export type ApiHandler = (req: NextApiRequest, res: NextApiResponse) => unknown;

/**
 * A standardized error response interface.
 */
interface ErrorResponse {
  error: {
    message: string;
    type: string;
    statusCode: number;
  };
}

/**
 * Middleware that wraps an API handler to provide centralized error handling.
 * @param handler The API handler to wrap.
 * @returns A new handler with error handling capabilities.
 */
export const withErrorHandler = (handler: ApiHandler) => {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    try {
      await handler(req, res);
    } catch (err) {
      // Default to a 500 Internal Server Error
      let statusCode = 500;
      let message = 'An unexpected internal server error occurred.';
      let errorType = 'InternalServerError';

      if (err instanceof BaseError) {
        // If it's a known, custom error, use its properties
        statusCode = err.statusCode;
        message = err.message;
        errorType = err.name;
      } else if (err instanceof Error) {
        // For generic errors, log them for debugging but don't expose details to the client
        console.error('Unhandled error:', err);
        message = 'An internal server error occurred.'; // Keep the message generic
      }

      // Ensure headers are not already sent
      if (!res.headersSent) {
        const errorResponse: ErrorResponse = {
          error: {
            message,
            type: errorType,
            statusCode,
          },
        };
        res.status(statusCode).json(errorResponse);
      }
    }
  };
};
