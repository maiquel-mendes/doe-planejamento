import type { NextApiResponse } from 'next';
import prisma from '@/lib/prisma';
import { authenticateToken, AuthenticatedRequest } from '@/lib/auth-middleware';
import { withErrorHandler } from '@/lib/api/error-handler';

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    const functions = await prisma.operationalFunction.findMany({
      orderBy: {
        name: 'asc',
      },
    });
    res.status(200).json(functions);

  } else if (req.method === 'POST') {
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
