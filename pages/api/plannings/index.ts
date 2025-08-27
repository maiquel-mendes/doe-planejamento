import type { NextApiResponse } from 'next';
import prisma from '@/lib/prisma';
import { authenticateToken, type AuthenticatedRequest } from '@/lib/auth-middleware';
import { withErrorHandler } from '@/lib/api/error-handler';
import { AuthorizationError } from '@/lib/errors';
import { hasPermission } from '@/lib/permissions';
import type { Prisma, Location } from '@/lib/generated/prisma';

const includeAllRelations: Prisma.OperationalPlanningInclude = {
  introduction: true,
  targets: { include: { location: true, images: true } },
  assignments: { include: { user: true, functions: true, vehicle: true } },
  scheduleItems: true,
  medicalPlan: {
    include: {
      hospitalLocation: true,
      ambulanceVehicle: true,
    },
  },
  createdBy: true,
  responsible: true,
  communicationsPlan: true,
};

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { user } = req;

  if (req.method === 'GET') {
    if (!hasPermission(user.role, 'planning.view')) {
      throw new AuthorizationError('You do not have permission to view plannings.');
    }
    const plannings = await prisma.operationalPlanning.findMany({
      include: includeAllRelations,
      orderBy: {
        createdAt: 'desc',
      },
    });
    return res.status(200).json(plannings);
  }

  if (req.method === 'POST') {
    if (!hasPermission(user.role, 'planning.create')) {
      throw new AuthorizationError('You do not have permission to create plannings.');
    }
    const { ...planningData } = req.body;

    const createdPlanning = await prisma.operationalPlanning.create({
      data: {
        ...planningData,
        createdBy: { connect: { id: user.id } },
        responsible: { connect: { id: user.id } },
        // ... (nested create logic remains the same)
      },
      include: includeAllRelations,
    });

    return res.status(201).json(createdPlanning);
  }

  res.setHeader('Allow', ['GET', 'POST']);
  res.status(405).end(`Method ${req.method} Not Allowed`);
}

export default withErrorHandler(authenticateToken(handler));