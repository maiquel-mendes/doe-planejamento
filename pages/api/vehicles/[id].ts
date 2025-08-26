import type { NextApiResponse } from 'next';
import prisma from '@/lib/prisma';
import { authenticateToken, AuthenticatedRequest } from '@/lib/auth-middleware';
import { withErrorHandler } from '@/lib/api/error-handler';
import { ValidationError, NotFoundError } from '@/lib/errors';

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { id } = req.query;

  if (typeof id !== 'string') {
    throw new ValidationError('Vehicle ID must be a string');
  }

  if (req.method === 'GET') {
    const vehicle = await prisma.vehicle.findUniqueOrThrow({
      where: { id },
    });
    res.status(200).json(vehicle);

  } else if (req.method === 'PUT') {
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
