import type { NextApiRequest, NextApiResponse } from 'next';
import jwt from 'jsonwebtoken';
import prisma from '@/lib/prisma';
import crypto from 'node:crypto';
import { withErrorHandler } from '@/lib/api/error-handler';
import { AuthenticationError } from '@/lib/errors';

async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end('Method Not Allowed');
  }

  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    throw new AuthenticationError('Refresh token not provided');
  }

  const hashedRefreshToken = crypto
    .createHash('sha256')
    .update(refreshToken)
    .digest('hex');

  const storedToken = await prisma.refreshToken.findFirst({
    where: { hashedToken: hashedRefreshToken, revoked: false },
    include: { user: true },
  });

  if (!storedToken || !storedToken.user) {
    throw new AuthenticationError('Invalid or revoked refresh token');
  }

  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is not defined in environment variables.');
    throw new Error('Server configuration error.');
  }

  const newAccessToken = jwt.sign(
    { userId: storedToken.user.id, role: storedToken.user.role },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );

  res.status(200).json({ accessToken: newAccessToken });
}

export default withErrorHandler(handler);