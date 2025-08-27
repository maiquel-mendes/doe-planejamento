import type { NextApiResponse } from 'next';
import prisma from '@/lib/prisma';
import { authenticateToken, type AuthenticatedRequest } from '@/lib/auth-middleware';
import { withErrorHandler } from '@/lib/api/error-handler';
import { ValidationError, NotFoundError, AuthorizationError } from '@/lib/errors';
import { hasPermission } from '@/lib/permissions';

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { id } = req.query;
  const { user } = req; // Get user from authenticated request

  if (typeof id !== 'string') {
    throw new ValidationError('Function ID must be a string');
  }

  if (req.method === 'GET') {
    if (!hasPermission(user.role, 'functions.view')) {
      throw new AuthorizationError('You do not have permission to view functions.');
    }
    const func = await prisma.operationalFunction.findUniqueOrThrow({
      where: { id },
    });
    res.status(200).json(func);

  } else if (req.method === 'PUT') {
    if (!hasPermission(user.role, 'functions.edit')) {
      throw new AuthorizationError('You do not have permission to edit functions.');
    }
    await prisma.operationalFunction.findUniqueOrThrow({ where: { id } });
    const updatedFunction = await prisma.operationalFunction.update({
      where: { id },
      data: {
        ...req.body,
        updatedAt: new Date(),
      },
    });
    res.status(200).json(updatedFunction);

  } else if (req.method === 'DELETE') {
    if (!hasPermission(user.role, 'functions.delete')) {
      throw new AuthorizationError('You do not have permission to delete functions.');
    }
    await prisma.operationalFunction.findUniqueOrThrow({ where: { id } });
    await prisma.operationalFunction.delete({
      where: { id },
    });
    res.status(204).end();

  } else {
    res.setHeader('Allow', ['GET', 'PUT', 'DELETE']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}

export default withErrorHandler(authenticateToken(handler));
