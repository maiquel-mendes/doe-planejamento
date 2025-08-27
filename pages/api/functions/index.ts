import type { NextApiResponse } from 'next';
import prisma from '@/lib/prisma';
import { authenticateToken, type AuthenticatedRequest } from '@/lib/auth-middleware';
import { withErrorHandler } from '@/lib/api/error-handler';
import { AuthorizationError } from '@/lib/errors';
import { hasPermission } from '@/lib/permissions';

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { user } = req; // Get user from authenticated request

  if (req.method === 'GET') {
    if (!hasPermission(user.role, 'functions.view')) {
      throw new AuthorizationError('You do not have permission to view functions.');
    }
    const functions = await prisma.operationalFunction.findMany({
      orderBy: {
        name: 'asc',
      },
    });
    res.status(200).json(functions);

  } else if (req.method === 'POST') {
    if (!hasPermission(user.role, 'functions.create')) {
      throw new AuthorizationError('You do not have permission to create functions.');
    }
    const newFunction = await prisma.operationalFunction.create({
      data: req.body,
    });
    res.status(201).json(newFunction);

  } else {
    res.setHeader('Allow', ['GET', 'POST']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}

export default withErrorHandler(authenticateToken(handler));
