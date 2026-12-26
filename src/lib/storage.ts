import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const VAULT_BUCKET = 'uploads';

let cachedClient: S3Client | null = null;

export function isStorageConfigured(): boolean {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      process.env.AWS_ENDPOINT_URL_S3
  );
}

export function getS3Client(): S3Client {
  if (!isStorageConfigured()) {
    throw new Error('Neon Object Storage environment variables are not configured.');
  }
  if (!cachedClient) {
    cachedClient = new S3Client({
      region: process.env.AWS_REGION || 'us-east-2',
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      },
    });
  }
  return cachedClient;
}

export async function uploadVaultObject(
  objectKey: string,
  body: Uint8Array,
  contentType: string
): Promise<void> {
  const s3 = getS3Client();
  await s3.send(
    new PutObjectCommand({
      Bucket: VAULT_BUCKET,
      Key: objectKey,
      Body: body,
      ContentType: contentType || 'application/octet-stream',
    })
  );
}

export async function getVaultDownloadUrl(
  objectKey: string,
  fileName: string,
  expiresInSeconds = 900
): Promise<string> {
  const s3 = getS3Client();
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: VAULT_BUCKET,
      Key: objectKey,
      ResponseContentDisposition: `attachment; filename="${safeName}"`,
    }),
    { expiresIn: expiresInSeconds }
  );
}

export async function deleteVaultObject(objectKey: string): Promise<void> {
  const s3 = getS3Client();
  await s3.send(
    new DeleteObjectCommand({
      Bucket: VAULT_BUCKET,
      Key: objectKey,
    })
  );
}
