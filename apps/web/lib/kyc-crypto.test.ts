import assert from "node:assert/strict";
import test from "node:test";
import { cosineSimilarity, decodeFaceTemplate, encodeFaceTemplate } from "./kyc-crypto";

const key = Buffer.alloc(32, 7);
const userId = "1592b998-4b2d-49eb-a835-7f749e30d6cf";
const submissionId = "0b772837-71b8-4a46-86fb-0dfc7cc10db8";

test("face templates round-trip and are bound to their applicant and case", () => {
  const embedding = new Float32Array([0.6, 0.8]);
  const encrypted = encodeFaceTemplate(embedding, key, userId, submissionId);

  assert.ok(encrypted.length > embedding.byteLength);
  assert.ok(Math.abs(cosineSimilarity(
    decodeFaceTemplate(encrypted, key, userId, submissionId),
    embedding
  ) - 1) < 1e-6);
  assert.throws(() => decodeFaceTemplate(encrypted, key, userId, "different-submission"));
});

test("face-template authentication rejects modified ciphertext", () => {
  const encrypted = encodeFaceTemplate(new Float32Array([1, 0]), key, userId, submissionId);
  encrypted[encrypted.length - 1] ^= 1;

  assert.throws(() => decodeFaceTemplate(encrypted, key, userId, submissionId));
});
