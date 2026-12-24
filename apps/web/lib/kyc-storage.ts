import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ApiError } from "./api";

type UploadParameters = {
  key: string;
  contentType: string;
  contentLength: number;
  checksumSha256: string;
  expiresIn: number;
};

let client: S3Client | undefined;

function storage() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new ApiError(503, "Private KYC storage is not configured", "kyc_storage_unavailable");
  }
  if (!client) {
    client = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey }
    });
  }
  return { client, bucket };
}

export async function createEvidenceUploadUrl(parameters: UploadParameters) {
  const { client: s3, bucket } = storage();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: parameters.key,
    ContentType: parameters.contentType,
    ContentLength: parameters.contentLength,
    Metadata: { sha256: parameters.checksumSha256.toLowerCase() }
  });
  return getSignedUrl(s3, command, { expiresIn: parameters.expiresIn });
}

export async function createEvidenceReadUrl(key: string, expiresIn: number) {
  const { client: s3, bucket } = storage();
  return getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: bucket, Key: key }),
    { expiresIn }
  );
}

export async function inspectEvidence(key: string) {
  const { client: s3, bucket } = storage();
  const response = await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
  return {
    contentLength: response.ContentLength,
    contentType: response.ContentType,
    checksumSha256: response.Metadata?.sha256?.toLowerCase()
  };
}

export async function readPrivateObject(key: string, maxBytes: number) {
  const { client: s3, bucket } = storage();
  const response = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!response.Body || !response.ContentLength || response.ContentLength > maxBytes) {
    throw new ApiError(400, "Private KYC object is missing or exceeds its size limit", "kyc_object_invalid");
  }
  const data = await response.Body.transformToByteArray();
  if (data.byteLength !== response.ContentLength || data.byteLength > maxBytes) {
    throw new ApiError(400, "Private KYC object size did not match its stored metadata", "kyc_object_invalid");
  }
  return Buffer.from(data);
}

export async function deleteEvidenceObject(key: string) {
  const { client: s3, bucket } = storage();
  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}
