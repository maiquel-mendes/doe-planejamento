import type { NextApiResponse } from 'next';
import prisma from '@/lib/prisma';
import { authenticateToken, type AuthenticatedRequest } from '@/lib/auth-middleware';
import { withErrorHandler } from '@/lib/api/error-handler';

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    const locations = await prisma.location.findMany({
      orderBy: {
        name: 'asc',
      },
    });
    res.status(200).json(locations);
  } else {
    res.setHeader('Allow', ['GET']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}

export default withErrorHandler(authenticateToken(handler));
