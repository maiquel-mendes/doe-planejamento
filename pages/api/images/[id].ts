import type { NextApiResponse } from 'next';
import prisma from '@/lib/prisma';
import { authenticateToken, type AuthenticatedRequest } from '@/lib/auth-middleware';
import { withErrorHandler } from '@/lib/api/error-handler';
import { ValidationError, NotFoundError, AuthorizationError } from '@/lib/errors';
import { hasPermission } from '@/lib/permissions';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { id } = req.query;
  const { user } = req; // Get user from authenticated request

  if (typeof id !== 'string') {
    throw new ValidationError('Image ID must be a string');
  }

  if (req.method === 'DELETE') {
    if (!hasPermission(user.role, 'images.delete')) {
      throw new AuthorizationError('You do not have permission to delete images.');
    }
    const imageToDelete = await prisma.image.findUniqueOrThrow({
      where: { id },
    });

    const cloudinaryResult = await cloudinary.uploader.destroy(imageToDelete.publicId);

    if (cloudinaryResult.result !== 'ok' && cloudinaryResult.result !== 'not found') {
      console.error('Cloudinary deletion failed:', cloudinaryResult);
      throw new Error('Failed to delete image from Cloudinary');
    }

    await prisma.image.delete({
      where: { id },
    });

    res.status(204).end();

  } else {
    res.setHeader('Allow', ['DELETE']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}

export default withErrorHandler(authenticateToken(handler));
