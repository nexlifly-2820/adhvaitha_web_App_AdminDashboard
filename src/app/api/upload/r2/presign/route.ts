import { NextResponse } from 'next/server';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const accountId = process.env.R2_ACCOUNT_ID || '';
const accessKeyId = process.env.R2_ACCESS_KEY_ID || '';
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY || '';
const bucket = process.env.R2_BUCKET || 'adhvaitha-media';
const publicUrl = (process.env.R2_PUBLIC_URL || 'https://media.nexlifly.in').replace(/\/$/, '');

// Keys live only in Vercel → Settings → Environment Variables (never in code)
const r2Ready = Boolean(accountId && accessKeyId && secretAccessKey);

const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
});

export async function POST(request: Request) {
  if (!r2Ready) return NextResponse.json({ error: 'Photo upload is not set up: add the R2 keys in Vercel.' }, { status: 500 });
  try {
    const body = await request.json();
    const filename = String(body.filename || 'media.mp4');
    const contentType = String(body.contentType || 'video/mp4');
    const folder = String(body.folder || 'adhvaitha_foods_videos');

    const ext = filename.includes('.') ? `.${filename.split('.').pop()}` : '';
    const cleanExt = ext.toLowerCase();
    const randomHex = crypto.randomBytes(8).toString('hex');
    const safeBaseName = filename
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 30);
    const key = `${folder.replace(/^\/|\/$/g, '')}/${safeBaseName}_${randomHex}${cleanExt}`;

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
    });

    const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 3600 });
    const finalPublicUrl = `${publicUrl}/${key}`;

    return NextResponse.json({
      success: true,
      uploadUrl,
      publicUrl: finalPublicUrl,
      key,
    });
  } catch (error: any) {
    console.error('Presign error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate upload URL' },
      { status: 500 }
    );
  }
}

