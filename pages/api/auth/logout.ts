import type { NextApiRequest, NextApiResponse } from 'next';
import prisma from '@/lib/prisma';
import crypto from 'crypto';
import { serialize } from 'cookie';
import { withErrorHandler } from '@/lib/api/error-handler';

async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end('Method Not Allowed');
  }

  const refreshToken = req.cookies.refreshToken;

  if (refreshToken) {
    try {
      const hashedRefreshToken = crypto.createHash('sha256').update(refreshToken).digest('hex');
      await prisma.refreshToken.updateMany({
        where: { hashedToken: hashedRefreshToken },
        data: { revoked: true },
      });
    } catch (error) {
      console.error('Error revoking refresh token:', error);
      // Don't throw, just log. The user should be logged out regardless.
    }
  }

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    sameSite: 'lax' as const,
    maxAge: -1,
  };

  res.setHeader('Set-Cookie', serialize('refreshToken', '', cookieOptions));
  res.status(200).json({ message: 'Logged out successfully' });
}

export default withErrorHandler(handler);
