import { v2 as cloudinary } from 'cloudinary';
import type { NextApiRequest, NextApiResponse } from 'next';
import { withErrorHandler } from '@/lib/api/error-handler';
import { ValidationError } from '@/lib/errors';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

type SignatureResponse = {
  signature: string;
  timestamp: number;
};

function handler(
  req: NextApiRequest,
  res: NextApiResponse<SignatureResponse>
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end('Method Not Allowed');
  }

  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!apiSecret) {
    throw new Error('Cloudinary API secret not configured.');
  }

  const paramsToSign = req.body.params_to_sign;
  if (!paramsToSign) {
    throw new ValidationError('Missing params_to_sign in request body');
  }

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    apiSecret
  );

  res.status(200).json({ signature, timestamp: paramsToSign.timestamp });
}

export default withErrorHandler(handler);
