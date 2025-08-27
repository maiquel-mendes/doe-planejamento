import type { NextApiResponse } from 'next';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { authenticateToken, type AuthenticatedRequest } from '@/lib/auth-middleware';
import { withErrorHandler } from '@/lib/api/error-handler';
import {
  ValidationError,
  NotFoundError,
  AuthorizationError,
} from '@/lib/errors';
import { hasPermission } from '@/lib/permissions';

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { id } = req.query;
  const { user } = req; // Get user from authenticated request

  if (typeof id !== 'string') {
    throw new ValidationError('User ID must be a string');
  }

  if (req.method === 'GET') {
    if (!hasPermission(user.role, 'users.view')) {
      throw new AuthorizationError('You do not have permission to view users.');
    }
    await prisma.user.findUniqueOrThrow({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        isActive: true,
      },
    });
    res.status(200).json(user);
  } else if (req.method === 'PUT') {
    if (!hasPermission(user.role, 'users.edit')) {
      throw new AuthorizationError('You do not have permission to edit users.');
    }
    const { password, ...dataToUpdate } = req.body;

    if (password) {
      (dataToUpdate as any).password = await bcrypt.hash(password, 10);
    }

    await prisma.user.findUniqueOrThrow({ where: { id } });

    const updatedUser = await prisma.user.update({
      where: { id },
      data: dataToUpdate,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        isActive: true,
      },
    });
    res.status(200).json(updatedUser);
  } else if (req.method === 'DELETE') {
    if (!hasPermission(user.role, 'users.delete')) {
      throw new AuthorizationError(
        'You do not have permission to delete users.',
      );
    }
    await prisma.user.findUniqueOrThrow({ where: { id } });

    await prisma.user.delete({
      where: { id },
    });
    res.status(204).end();
  } else {
    res.setHeader('Allow', ['GET', 'PUT', 'DELETE']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}

export default withErrorHandler(authenticateToken(handler));
