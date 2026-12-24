import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export function encodeFaceTemplate(
  embedding: Float32Array,
  key: Buffer,
  userId: string,
  submissionId: string
) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from(`duys-kyc-face-template:v1:${userId}:${submissionId}`, "ascii"));
  const rawEmbedding = Buffer.from(embedding.buffer, embedding.byteOffset, embedding.byteLength);
  const encrypted = Buffer.concat([cipher.update(rawEmbedding), cipher.final()]);
  return Buffer.concat([nonce, encrypted, cipher.getAuthTag()]);
}

export function decodeFaceTemplate(
  ciphertext: Uint8Array,
  key: Buffer,
  userId: string,
  submissionId: string
) {
  const data = Buffer.from(ciphertext);
  if (data.length < 29) throw new Error("Invalid encrypted KYC template");
  const nonce = data.subarray(0, 12);
  const tag = data.subarray(data.length - 16);
  const decipher = createDecipheriv("aes-256-gcm", key, nonce);
  decipher.setAAD(Buffer.from(`duys-kyc-face-template:v1:${userId}:${submissionId}`, "ascii"));
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(data.subarray(12, -16)), decipher.final()]);
  if (!plaintext.length || plaintext.length % Float32Array.BYTES_PER_ELEMENT !== 0) {
    throw new Error("Invalid KYC template data");
  }
  const values = new Float32Array(
    plaintext.buffer.slice(plaintext.byteOffset, plaintext.byteOffset + plaintext.byteLength)
  );
  if (!values.every(Number.isFinite)) throw new Error("Invalid KYC template values");
  let norm = 0;
  for (const value of values) norm += value * value;
  norm = Math.sqrt(norm);
  if (!Number.isFinite(norm) || !norm) throw new Error("Invalid KYC template norm");
  return Float32Array.from(values, (value) => value / norm);
}

export function cosineSimilarity(left: Float32Array, right: Float32Array) {
  if (left.length !== right.length) throw new Error("KYC face model versions are incompatible");
  let dot = 0;
  let leftNorm = 0;
  let rightNorm = 0;
  for (let index = 0; index < left.length; index += 1) {
    dot += left[index] * right[index];
    leftNorm += left[index] * left[index];
    rightNorm += right[index] * right[index];
  }
  const denominator = Math.sqrt(leftNorm) * Math.sqrt(rightNorm);
  if (!Number.isFinite(dot) || !Number.isFinite(denominator) || !denominator) {
    throw new Error("KYC face embedding is invalid");
  }
  return dot / denominator;
}
