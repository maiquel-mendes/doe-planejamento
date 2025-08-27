import type { NextApiResponse } from 'next';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { authenticateToken, type AuthenticatedRequest } from '@/lib/auth-middleware';
import { withErrorHandler } from '@/lib/api/error-handler';
import { ValidationError, ConflictError, AuthorizationError } from '@/lib/errors';
import { hasPermission } from '@/lib/permissions';

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { user } = req; // Get user from authenticated request

  if (req.method === 'GET') {
    if (!hasPermission(user.role, 'users.view')) {
      throw new AuthorizationError('You do not have permission to view users.');
    }
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, createdAt: true, isActive: true },
      orderBy: { name: 'asc' },
    });
    res.status(200).json(users);

  } else if (req.method === 'POST') {
    if (!hasPermission(user.role, 'users.create')) {
      throw new AuthorizationError('You do not have permission to create users.');
    }
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      throw new ValidationError('Missing required fields');
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new ConflictError('User with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
        isActive: true,
      },
    });

    const { password: _, ...userWithoutPassword } = newUser;
    res.status(201).json(userWithoutPassword);

  } else {
    res.setHeader('Allow', ['GET', 'POST']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}

export default withErrorHandler(authenticateToken(handler));
