import jwt from 'jsonwebtoken';
import type { NextApiRequest, NextApiResponse } from 'next';
import { AuthenticationError, AuthorizationError } from './errors';
import type { UserRole } from '@/types/auth';

// Define a new interface for requests that have been authenticated.
export interface AuthenticatedRequest extends NextApiRequest {
  user: {
    id: string;
    role: UserRole;
  };
}

// Define the type for a handler that uses the AuthenticatedRequest.
export type AuthenticatedHandler = (
  req: AuthenticatedRequest,
  res: NextApiResponse,
) => Promise<void | NextApiResponse<any>> | void | NextApiResponse<any>;

/**
 * Middleware to authenticate a token from the Authorization header.
 * @param handler The handler to be executed if authentication is successful.
 */
export const authenticateToken = (handler: AuthenticatedHandler) => {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      throw new AuthenticationError('Authentication token required');
    }

    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET is not defined in environment variables.');
      // This is a server configuration issue, so we throw a generic error.
      throw new Error('Server configuration error.');
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET) as {
        userId: string;
        role: string;
      };

      // Attach user information to the request object.
      (req as AuthenticatedRequest).user = {
        id: decoded.userId,
        role: decoded.role as UserRole,
      };

      return handler(req as AuthenticatedRequest, res);
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        // If the token is expired, we throw a specific error so the client can handle it.
        throw new AuthenticationError('Token expired');
      }
      // For other errors (e.g., invalid signature), it's an authorization issue.
      throw new AuthorizationError('Invalid token');
    }
  };
};
