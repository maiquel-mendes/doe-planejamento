import type { NextApiResponse } from 'next';
import prisma from '@/lib/prisma';
import { authenticateToken, type AuthenticatedRequest } from '@/lib/auth-middleware';
import { withErrorHandler } from '@/lib/api/error-handler';
import { AuthorizationError } from '@/lib/errors';
import { hasPermission } from '@/lib/permissions';

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { user } = req; // Get user from authenticated request

  if (req.method === 'GET') {
    if (!hasPermission(user.role, 'vehicles.view')) {
      throw new AuthorizationError('You do not have permission to view vehicles.');
    }
    const vehicles = await prisma.vehicle.findMany({
      orderBy: {
        prefix: 'asc',
      },
    });
    res.status(200).json(vehicles);

  } else if (req.method === 'POST') {
    if (!hasPermission(user.role, 'vehicles.create')) {
      throw new AuthorizationError('You do not have permission to create vehicles.');
    }
    const newVehicle = await prisma.vehicle.create({
      data: req.body,
    });
    res.status(201).json(newVehicle);

  } else {
    res.setHeader('Allow', ['GET', 'POST']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}

export default withErrorHandler(authenticateToken(handler));
