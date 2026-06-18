import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';
dotenv.config();

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const BUCKET = process.env.S3_BUCKET_NAME;
const REGION = process.env.AWS_REGION;

/**
 * Upload a file buffer to S3.
 * @returns {{ key: string, url: string }}
 */
export async function uploadFile(buffer, originalName, mimeType, folder = 'uploads') {
  const ext = originalName.split('.').pop();
  const key = `${folder}/${uuidv4()}.${ext}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
    })
  );

  const url = `https://${BUCKET}.s3.${REGION}.amazonaws.com/${key}`;
  return { key, url };
}

/**
 * Download a file from S3 by key and return as Buffer.
 */
export async function downloadFile(key) {
  const response = await s3.send(
    new GetObjectCommand({ Bucket: BUCKET, Key: key })
  );
  return streamToBuffer(response.Body);
}

/**
 * Extract S3 object key from a full S3 URL.
 */
export function extractKeyFromUrl(url) {
  const prefix = `https://${BUCKET}.s3.${REGION}.amazonaws.com/`;
  return url.replace(prefix, '');
}

function streamToBuffer(stream) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });
}
