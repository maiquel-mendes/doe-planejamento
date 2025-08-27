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
    throw new ValidationError('Vehicle ID must be a string');
  }

  if (req.method === 'GET') {
    if (!hasPermission(user.role, 'vehicles.view')) {
      throw new AuthorizationError('You do not have permission to view vehicles.');
    }
    const vehicle = await prisma.vehicle.findUniqueOrThrow({
      where: { id },
    });
    res.status(200).json(vehicle);

  } else if (req.method === 'PUT') {
    if (!hasPermission(user.role, 'vehicles.edit')) {
      throw new AuthorizationError('You do not have permission to edit vehicles.');
    }
    await prisma.vehicle.findUniqueOrThrow({ where: { id } });
    const updatedVehicle = await prisma.vehicle.update({
      where: { id },
      data: {
        ...req.body,
        updatedAt: new Date(),
      },
    });
    res.status(200).json(updatedVehicle);

  } else if (req.method === 'DELETE') {
    if (!hasPermission(user.role, 'vehicles.delete')) {
      throw new AuthorizationError('You do not have permission to delete vehicles.');
    }
    await prisma.vehicle.findUniqueOrThrow({ where: { id } });
    await prisma.vehicle.delete({
      where: { id },
    });
    res.status(204).end();

  } else {
    res.setHeader('Allow', ['GET', 'PUT', 'DELETE']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}

export default withErrorHandler(authenticateToken(handler));
