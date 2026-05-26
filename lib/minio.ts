import * as Minio from 'minio';

const endPointUrl = process.env.MINIO_ENDPOINT || 'http://localhost:9000';
const url = new URL(endPointUrl);

export const minioClient = new Minio.Client({
  endPoint: url.hostname,
  port: parseInt(url.port) || 9000,
  useSSL: url.protocol === 'https:',
  accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
  secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin123',
});

export const BUCKET_NAME = process.env.MINIO_BUCKET || 'documents';

let initializationPromise: Promise<void> | null = null;

export async function initializeMinio() {
  try {
    const exists = await minioClient.bucketExists(BUCKET_NAME);
    if (!exists) {
      await minioClient.makeBucket(BUCKET_NAME, 'us-east-1');
      console.log(`Bucket '${BUCKET_NAME}' created successfully.`);
    }

    await minioClient.setBucketPolicy(
      BUCKET_NAME,
      JSON.stringify({ Version: '2012-10-17', Statement: [] })
    );
  } catch (error) {
    console.error('Error initializing MinIO:', error);
  }
}

export function ensureMinioInitialized() {
  initializationPromise ??= initializeMinio();
  return initializationPromise;
}
