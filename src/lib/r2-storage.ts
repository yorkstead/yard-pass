import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';

declare global {
  var _yardpassR2Client: S3Client | undefined;
}

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
    process.env.R2_ACCESS_KEY_ID &&
    process.env.R2_SECRET_ACCESS_KEY &&
    process.env.R2_BUCKET_NAME
  );
}

export function getR2Client(): S3Client {
  if (!global._yardpassR2Client) {
    const accountId = process.env.R2_ACCOUNT_ID;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

    if (!accountId || !accessKeyId || !secretAccessKey) {
      throw new Error('Cloudflare R2 credentials are not configured in environment variables.');
    }

    global._yardpassR2Client = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }

  return global._yardpassR2Client;
}

export async function uploadPhotoToR2({
  key,
  buffer,
  contentType,
}: {
  key: string;
  buffer: Buffer | Uint8Array;
  contentType: string;
}): Promise<{ url: string; key: string }> {
  const client = getR2Client();
  const bucket = process.env.R2_BUCKET_NAME;

  if (!bucket) {
    throw new Error('R2_BUCKET_NAME is not configured.');
  }

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  );

  let url: string;
  const configuredPublic = process.env.R2_PUBLIC_URL?.trim();
  // .r2.cloudflarestorage.com is the private S3 API endpoint which rejects unsigned browser GET requests with 400.
  // Use public CDN/custom domain if configured; otherwise use the /api/media proxy.
  if (configuredPublic && !configuredPublic.includes('.r2.cloudflarestorage.com')) {
    const base = configuredPublic.replace(/\/$/, '');
    url = `${base}/${key}`;
  } else {
    url = `/api/media?key=${encodeURIComponent(key)}`;
  }

  return { url, key };
}

export async function getPhotoFromR2(key: string) {
  const client = getR2Client();
  const bucket = process.env.R2_BUCKET_NAME;

  if (!bucket) {
    throw new Error('R2_BUCKET_NAME is not configured.');
  }

  const response = await client.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );

  return {
    body: response.Body,
    contentType: response.ContentType || 'image/jpeg',
    contentLength: response.ContentLength,
  };
}
