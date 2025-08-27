import type { NextApiResponse } from 'next';
import prisma from '@/lib/prisma';
import { authenticateToken, type AuthenticatedRequest } from '@/lib/auth-middleware';
import { withErrorHandler } from '@/lib/api/error-handler';
import { NotFoundError, ValidationError, AuthorizationError } from '@/lib/errors';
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
  const { id } = req.query;
  const { user } = req; // Get user from authenticated request

  if (typeof id !== 'string') {
    throw new ValidationError('Invalid Planning ID');
  }

  if (req.method === 'GET') {
    if (!hasPermission(user.role, 'planning.view')) {
      throw new AuthorizationError('You do not have permission to view this planning.');
    }
    const planning = await prisma.operationalPlanning.findUniqueOrThrow({
      where: { id },
      include: includeAllRelations,
    });
    return res.status(200).json(planning);
  }

  if (req.method === 'PUT') {
    if (!hasPermission(user.role, 'planning.edit')) {
      throw new AuthorizationError('You do not have permission to edit this planning.');
    }
    const {
      introduction,
      targets,
      assignments,
      scheduleItems,
      medicalPlan,
      communicationsPlan,
      ...mainPlanningData
    } = req.body;

    type ScheduleItemData = { time: string; activity: string };

    const updatedPlanning = await prisma.$transaction(async (tx) => {
      await tx.operationalPlanning.update({
        where: { id },
        data: {
          ...mainPlanningData,
          ...(introduction && { introduction: { upsert: { where: { planningId: id }, create: { ...introduction }, update: introduction } } }),
        },
      });

      if (medicalPlan) {
        const { id: locId, ...locationData } = medicalPlan.hospitalLocation as Location;
        const hospitalLocation = await tx.location.upsert({
          where: { id: locId || 'undefined' },
          create: locationData,
          update: locationData,
        });

        await tx.medicalPlan.upsert({
          where: { planningId: id },
          create: {
            planningId: id,
            procedures: medicalPlan.procedures,
            ambulanceVehicleId: medicalPlan.ambulanceVehicleId,
            hospitalLocationId: hospitalLocation.id,
          },
          update: {
            procedures: medicalPlan.procedures,
            ambulanceVehicleId: medicalPlan.ambulanceVehicleId,
            hospitalLocationId: hospitalLocation.id,
          },
        });
      }

      await tx.planningTarget.deleteMany({ where: { planningId: id } });
      if (targets && targets.length > 0) {
        for (const target of targets) {
          const { id: locId, ...locationData } = target.location as Location;
          const location = await tx.location.upsert({
            where: { id: locId || 'undefined' },
            create: locationData,
            update: locationData,
          });

          await tx.planningTarget.create({
            data: {
              planningId: id,
              targetName: target.targetName,
              description: target.description,
              locationId: location.id,
              images: {
                create: target.images?.map((image: { url: string; publicId: string }) => ({
                  url: image.url,
                  publicId: image.publicId,
                })) || [],
              },
            },
          });
        }
      }

      await tx.planningAssignment.deleteMany({ where: { planningId: id } });
      if (assignments && assignments.length > 0) {
        for (const assignment of assignments) {
          if (assignment.userId && assignment.functionIds?.length > 0) {
            await tx.planningAssignment.create({
              data: {
                planningId: id,
                userId: assignment.userId,
                vehicleId: assignment.vehicleId,
                functions: {
                  connect: assignment.functionIds.map((fid: string) => ({ id: fid }))
                },
              },
            });
          }
        }
      }

      await tx.planningScheduleItem.deleteMany({ where: { planningId: id } });
      if (scheduleItems && scheduleItems.length > 0) {
        await tx.planningScheduleItem.createMany({
          data: scheduleItems.map((item: ScheduleItemData) => ({ 
            time: new Date(item.time), 
            activity: item.activity, 
            planningId: id 
          })),
        });
      }

      return tx.operationalPlanning.findUniqueOrThrow({
        where: { id },
        include: includeAllRelations,
      });
    });

    return res.status(200).json(updatedPlanning);
  }

  if (req.method === 'DELETE') {
    if (!hasPermission(user.role, 'planning.delete')) {
      throw new AuthorizationError('You do not have permission to delete this planning.');
    }
    await prisma.operationalPlanning.findUniqueOrThrow({ where: { id } });

    await prisma.$transaction(async (tx) => {
      await tx.introductionSection.deleteMany({ where: { planningId: id } });
      await tx.planningTarget.deleteMany({ where: { planningId: id } });
      await tx.planningAssignment.deleteMany({ where: { planningId: id } });
      await tx.planningScheduleItem.deleteMany({ where: { planningId: id } });
      await tx.medicalPlan.deleteMany({ where: { planningId: id } });
      await tx.communicationsPlan.deleteMany({ where: { planningId: id } });
      await tx.operationalPlanning.delete({ where: { id } });
    });

    return res.status(204).end();
  }

  res.setHeader('Allow', ['GET', 'PUT', 'DELETE']);
  res.status(405).end(`Method ${req.method} Not Allowed`);
}

export default withErrorHandler(authenticateToken(handler));
