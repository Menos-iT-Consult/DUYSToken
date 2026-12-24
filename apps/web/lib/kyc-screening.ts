import {
  createHash,
  timingSafeEqual
} from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { readPrivateObject } from "@/lib/kyc-storage";
import { cosineSimilarity, decodeFaceTemplate, encodeFaceTemplate } from "@/lib/kyc-crypto";
import sharp from "sharp";
import * as ort from "onnxruntime-web/wasm";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 40_000_000;
const MAX_IMAGE_DIMENSION = 8000;
const MIN_IMAGE_DIMENSION = 320;
const DETECTOR_SIZE = 640;
const SCREENING_TIMEOUT_MS = 22_000;
const TEMPLATE_SEARCH_LIMIT = 500;
const MODEL_VERSION = "node-yunet-2023mar-sface-2021dec-v1";
const ENCRYPTION_KEY_VERSION = process.env.KYC_ENCRYPTION_KEY_VERSION ?? "v1";
const MODEL_MAX_BYTES = 50 * 1024 * 1024;
const MODEL_CHECKSUMS = {
  KYC_YUNET_MODEL_KEY: "8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4",
  KYC_SFACE_MODEL_KEY: "0ba9fbfa01b5270c96627c4ef784da859931e02f04419c829e83484087c34e79"
} as const;

type Thresholds = {
  selfieMatch: number;
  duplicateMatch: number;
  minQuality: number;
};

type ScreeningFinding = { code: string } & Record<string, string | number>;

type ImageData = {
  rgb: Uint8Array;
  width: number;
  height: number;
  format: string;
  blurVariance: number;
  underexposedFraction: number;
  overexposedFraction: number;
};

type Face = {
  x: number;
  y: number;
  width: number;
  height: number;
  landmarks: number[];
  score: number;
};

type ModelSessions = {
  detector: ort.InferenceSession;
  recognizer: ort.InferenceSession;
};

type EvidenceRow = {
  id: string;
  type: "ID_FRONT" | "ID_BACK" | "SELFIE";
  objectKey: string;
  contentType: string;
  sizeBytes: bigint;
  checksumSha256: string;
};

let modelSessionsPromise: Promise<ModelSessions> | undefined;

function requiredModelSetting(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error("KYC model storage is not configured");
  return value;
}

async function loadModel(keyName: keyof typeof MODEL_CHECKSUMS, maxBytes: number) {
  const key = requiredModelSetting(keyName);
  const model = await readPrivateObject(key, maxBytes);
  const expected = Buffer.from(MODEL_CHECKSUMS[keyName], "hex");
  const actual = createHash("sha256").update(model).digest();
  if (!timingSafeEqual(actual, expected)) throw new Error("KYC model checksum did not match");
  return new Uint8Array(model);
}

function getModelSessions() {
  if (!modelSessionsPromise) {
    modelSessionsPromise = (async () => {
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = false;
      const [detectorModel, recognizerModel] = await Promise.all([
        loadModel("KYC_YUNET_MODEL_KEY", 5 * 1024 * 1024),
        loadModel("KYC_SFACE_MODEL_KEY", MODEL_MAX_BYTES)
      ]);
      const options = { executionProviders: ["wasm"], graphOptimizationLevel: "all" as const };
      const [detector, recognizer] = await Promise.all([
        ort.InferenceSession.create(detectorModel, options),
        ort.InferenceSession.create(recognizerModel, options)
      ]);
      return { detector, recognizer };
    })().catch((error: unknown) => {
      modelSessionsPromise = undefined;
      throw error;
    });
  }
  return modelSessionsPromise;
}

function imageMetrics(image: ImageData) {
  const gray = new Uint8Array(image.width * image.height);
  let underexposed = 0;
  let overexposed = 0;
  for (let pixel = 0, offset = 0; pixel < gray.length; pixel += 1, offset += 3) {
    const value = Math.round(
      image.rgb[offset] * 0.299 + image.rgb[offset + 1] * 0.587 + image.rgb[offset + 2] * 0.114
    );
    gray[pixel] = value;
    if (value < 8) underexposed += 1;
    if (value > 247) overexposed += 1;
  }

  let laplacianSum = 0;
  let laplacianSquaredSum = 0;
  let samples = 0;
  for (let y = 1; y < image.height - 1; y += 1) {
    for (let x = 1; x < image.width - 1; x += 1) {
      const index = y * image.width + x;
      const laplacian =
        4 * gray[index] -
        gray[index - 1] -
        gray[index + 1] -
        gray[index - image.width] -
        gray[index + image.width];
      laplacianSum += laplacian;
      laplacianSquaredSum += laplacian * laplacian;
      samples += 1;
    }
  }
  const mean = laplacianSum / samples;
  return {
    blurVariance: laplacianSquaredSum / samples - mean * mean,
    underexposedFraction: underexposed / gray.length,
    overexposedFraction: overexposed / gray.length
  };
}

async function decodeImage(data: Buffer, contentType: string): Promise<ImageData> {
  if (!data.length) throw new Error("image_empty");
  const source = sharp(data, { limitInputPixels: MAX_IMAGE_PIXELS, failOn: "error", animated: false });
  const metadata = await source.metadata();
  const formats: Record<string, string> = {
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp"
  };
  if (!metadata.format || !formats[metadata.format]) throw new Error("unsupported_image_format");
  if (formats[metadata.format] !== contentType.toLowerCase()) {
    throw new Error("image_content_type_mismatch");
  }
  if (!metadata.width || !metadata.height || metadata.width < MIN_IMAGE_DIMENSION ||
      metadata.height < MIN_IMAGE_DIMENSION) {
    throw new Error("image_dimensions_too_small");
  }
  if (metadata.width > MAX_IMAGE_DIMENSION || metadata.height > MAX_IMAGE_DIMENSION) {
    throw new Error("image_dimensions_too_large");
  }
  if (metadata.width * metadata.height > MAX_IMAGE_PIXELS) throw new Error("image_pixel_limit_exceeded");

  const decoded = await source
    .rotate()
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (decoded.info.channels !== 3) throw new Error("image_decode_failed");
  const measurements = imageMetrics({
    rgb: decoded.data,
    width: decoded.info.width,
    height: decoded.info.height,
    format: metadata.format,
    blurVariance: 0,
    underexposedFraction: 0,
    overexposedFraction: 0
  });
  return {
    rgb: decoded.data,
    width: decoded.info.width,
    height: decoded.info.height,
    format: metadata.format,
    ...measurements
  };
}

function qualityFindings(type: string, image: ImageData, minimum: number) {
  const blurScore = Math.min(1, image.blurVariance / 500);
  const exposureScore = Math.max(
    0,
    1 - Math.min(1, (image.underexposedFraction + image.overexposedFraction) / 0.35)
  );
  const score = 0.65 * blurScore + 0.35 * exposureScore;
  const findings: ScreeningFinding[] = [];
  if (image.blurVariance < 35) findings.push({ code: "image_blurry", evidenceType: type });
  if (image.underexposedFraction > 0.35) findings.push({ code: "image_underexposed", evidenceType: type });
  if (image.overexposedFraction > 0.35) findings.push({ code: "image_overexposed", evidenceType: type });
  if (score < minimum) findings.push({ code: "image_quality_below_threshold", evidenceType: type });
  return { score, findings };
}

function clampProbability(value: number) {
  return Math.max(0, Math.min(1, value));
}

function intersectionOverUnion(left: Face, right: Face) {
  const x1 = Math.max(left.x, right.x);
  const y1 = Math.max(left.y, right.y);
  const x2 = Math.min(left.x + left.width, right.x + right.width);
  const y2 = Math.min(left.y + left.height, right.y + right.height);
  const intersection = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = left.width * left.height + right.width * right.height - intersection;
  return union > 0 ? intersection / union : 0;
}

function tensorData(tensor: ort.Tensor, expectedLength: number) {
  if (!(tensor.data instanceof Float32Array) || tensor.data.length !== expectedLength) {
    throw new Error("KYC model output tensor has an unsupported shape");
  }
  return tensor.data;
}

async function detectFaces(image: ImageData, session: ort.InferenceSession): Promise<Face[]> {
  const resized = await sharp(image.rgb, {
    raw: { width: image.width, height: image.height, channels: 3 }
  })
    .resize({ width: DETECTOR_SIZE, height: DETECTOR_SIZE, fit: "inside", withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const scale = resized.info.width / image.width;
  const inputWidth = Math.ceil(resized.info.width / 32) * 32;
  const inputHeight = Math.ceil(resized.info.height / 32) * 32;
  const input = new Float32Array(3 * inputWidth * inputHeight);
  for (let y = 0; y < resized.info.height; y += 1) {
    for (let x = 0; x < resized.info.width; x += 1) {
      const source = (y * resized.info.width + x) * 3;
      const pixel = y * inputWidth + x;
      input[pixel] = resized.data[source + 2];
      input[inputWidth * inputHeight + pixel] = resized.data[source + 1];
      input[2 * inputWidth * inputHeight + pixel] = resized.data[source];
    }
  }

  const result = await session.run({
    [session.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, inputHeight, inputWidth])
  });
  const candidates: Face[] = [];
  for (const stride of [8, 16, 32]) {
    const name = `cls_${stride}`;
    const columns = inputWidth / stride;
    const rows = inputHeight / stride;
    const cells = columns * rows;
    const classes = tensorData(result[name], cells);
    const objects = tensorData(result[`obj_${stride}`], cells);
    const boxes = tensorData(result[`bbox_${stride}`], cells * 4);
    const landmarks = tensorData(result[`kps_${stride}`], cells * 10);
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const index = row * columns + column;
        const score = Math.sqrt(clampProbability(classes[index]) * clampProbability(objects[index]));
        if (score < 0.8) continue;
        const centerX = (column + boxes[index * 4]) * stride;
        const centerY = (row + boxes[index * 4 + 1]) * stride;
        const width = Math.exp(boxes[index * 4 + 2]) * stride;
        const height = Math.exp(boxes[index * 4 + 3]) * stride;
        candidates.push({
          x: (centerX - width / 2) / scale,
          y: (centerY - height / 2) / scale,
          width: width / scale,
          height: height / scale,
          landmarks: Array.from({ length: 10 }, (_, offset) =>
            ((landmarks[index * 10 + offset] + (offset % 2 === 0 ? column : row)) * stride) / scale
          ),
          score
        });
      }
    }
  }

  candidates.sort((left, right) => right.score - left.score);
  const selected: Face[] = [];
  for (const candidate of candidates.slice(0, 5000)) {
    if (selected.every((face) => intersectionOverUnion(face, candidate) <= 0.3)) {
      selected.push(candidate);
      if (selected.length === 50) break;
    }
  }
  return selected;
}

function visibleFace(face: Face, image: ImageData) {
  const marginX = image.width * 0.005;
  const marginY = image.height * 0.005;
  const areaFraction = face.width * face.height / (image.width * image.height);
  return face.score >= 0.8 &&
    face.x >= marginX &&
    face.y >= marginY &&
    face.x + face.width <= image.width - marginX &&
    face.y + face.height <= image.height - marginY &&
    areaFraction >= 0.005;
}

function alignFace(image: ImageData, face: Face) {
  const target = [
    [38.2946, 51.6963],
    [73.5318, 51.5014],
    [56.0252, 71.7366],
    [41.5493, 92.3655],
    [70.7299, 92.2041]
  ];
  const source = Array.from({ length: 5 }, (_, point) => [
    face.landmarks[point * 2],
    face.landmarks[point * 2 + 1]
  ]);
  const sourceMean = [0, 1].map((axis) => source.reduce((sum, point) => sum + point[axis], 0) / 5);
  const targetMean = [0, 1].map((axis) => target.reduce((sum, point) => sum + point[axis], 0) / 5);
  let a = 0;
  let b = 0;
  let denominator = 0;
  for (let point = 0; point < 5; point += 1) {
    const sx = source[point][0] - sourceMean[0];
    const sy = source[point][1] - sourceMean[1];
    const tx = target[point][0] - targetMean[0];
    const ty = target[point][1] - targetMean[1];
    a += sx * tx + sy * ty;
    b += sx * ty - sy * tx;
    denominator += sx * sx + sy * sy;
  }
  const magnitude = Math.hypot(a, b);
  if (!denominator || !magnitude) throw new Error("KYC face alignment failed");
  a /= denominator;
  b /= denominator;
  const translateX = targetMean[0] - a * sourceMean[0] + b * sourceMean[1];
  const translateY = targetMean[1] - b * sourceMean[0] - a * sourceMean[1];
  const normSquared = a * a + b * b;
  const aligned = new Uint8Array(112 * 112 * 3);
  for (let y = 0; y < 112; y += 1) {
    for (let x = 0; x < 112; x += 1) {
      const destX = x - translateX;
      const destY = y - translateY;
      const srcX = (a * destX + b * destY) / normSquared;
      const srcY = (-b * destX + a * destY) / normSquared;
      const x0 = Math.floor(srcX);
      const y0 = Math.floor(srcY);
      const x1 = x0 + 1;
      const y1 = y0 + 1;
      const fx = srcX - x0;
      const fy = srcY - y0;
      for (let channel = 0; channel < 3; channel += 1) {
        const sample = (sampleX: number, sampleY: number) => {
          if (sampleX < 0 || sampleX >= image.width || sampleY < 0 || sampleY >= image.height) return 0;
          return image.rgb[(sampleY * image.width + sampleX) * 3 + channel];
        };
        aligned[(y * 112 + x) * 3 + channel] = Math.round(
          sample(x0, y0) * (1 - fx) * (1 - fy) +
          sample(x1, y0) * fx * (1 - fy) +
          sample(x0, y1) * (1 - fx) * fy +
          sample(x1, y1) * fx * fy
        );
      }
    }
  }
  return aligned;
}

async function faceEmbedding(image: ImageData, face: Face, session: ort.InferenceSession) {
  const aligned = alignFace(image, face);
  const input = new Float32Array(3 * 112 * 112);
  for (let pixel = 0; pixel < 112 * 112; pixel += 1) {
    input[pixel] = aligned[pixel * 3];
    input[112 * 112 + pixel] = aligned[pixel * 3 + 1];
    input[2 * 112 * 112 + pixel] = aligned[pixel * 3 + 2];
  }
  const result = await session.run({
    [session.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, 112, 112])
  });
  const embedding = result[session.outputNames[0]].data;
  if (!(embedding instanceof Float32Array) || !embedding.length || !embedding.every(Number.isFinite)) {
    throw new Error("KYC face model returned an invalid embedding");
  }
  let norm = 0;
  for (const value of embedding) norm += value * value;
  norm = Math.sqrt(norm);
  if (!Number.isFinite(norm) || !norm) throw new Error("KYC face model returned an empty embedding");
  return Float32Array.from(embedding, (value) => value / norm);
}

function encryptionKey() {
  const encoded = process.env.KYC_ENCRYPTION_KEY;
  if (!encoded) throw new Error("KYC template encryption is not configured");
  if (!/^[A-Za-z0-9+/]{43}=$/.test(encoded)) {
    throw new Error("KYC template encryption key must be canonical base64");
  }
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32 || key.toString("base64") !== encoded) {
    throw new Error("KYC template encryption key must decode to 32 bytes");
  }
  return key;
}

async function loadThresholds(): Promise<Thresholds> {
  const keys = [
    "kyc_selfie_match_threshold",
    "kyc_duplicate_match_threshold",
    "kyc_min_image_quality_score"
  ];
  const rows = await prisma.systemConfig.findMany({
    where: { key: { in: keys } },
    select: { key: true, valueJson: true }
  });
  const values = new Map(rows.map((row: { key: string; valueJson: unknown }) => [row.key, row.valueJson]));
  const read = (key: string) => {
    const value = values.get(key);
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
      throw new Error("KYC screening thresholds are invalid");
    }
    return value;
  };
  return {
    selfieMatch: read(keys[0]),
    duplicateMatch: read(keys[1]),
    minQuality: read(keys[2])
  };
}

async function readEvidence(item: EvidenceRow) {
  const sizeBytes = Number(item.sizeBytes);
  if (!Number.isSafeInteger(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_IMAGE_BYTES) {
    throw new Error("KYC evidence size is invalid");
  }
  const data = await readPrivateObject(item.objectKey, MAX_IMAGE_BYTES);
  const checksum = createHash("sha256").update(data).digest("hex");
  if (data.length !== sizeBytes || checksum !== item.checksumSha256.toLowerCase()) {
    throw new Error("KYC evidence integrity validation failed");
  }
  return data;
}

async function findDuplicate(
  embedding: Float32Array,
  userId: string,
  submissionId: string,
  key: Buffer,
  threshold: number
) {
  const now = new Date();
  const templates = await prisma.kycFaceTemplate.findMany({
    where: {
      userId: { not: userId },
      submissionId: { not: submissionId },
      deletedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }]
    },
    orderBy: { createdAt: "asc" },
    take: TEMPLATE_SEARCH_LIMIT + 1,
    select: {
      submissionId: true,
      userId: true,
      encryptedEmbedding: true,
      encryptionKeyVersion: true,
      modelVersion: true
    }
  });
  if (templates.length > TEMPLATE_SEARCH_LIMIT) return { matched: false, unavailable: true };

  let maximum: number | undefined;
  let unavailable = false;
  for (const template of templates) {
    if (template.modelVersion !== MODEL_VERSION || template.encryptionKeyVersion !== ENCRYPTION_KEY_VERSION) {
      unavailable = true;
      continue;
    }
    try {
      const existing = decodeFaceTemplate(
        template.encryptedEmbedding,
        key,
        template.userId,
        template.submissionId
      );
      const score = cosineSimilarity(embedding, existing);
      maximum = maximum === undefined ? score : Math.max(maximum, score);
    } catch {
      unavailable = true;
    }
  }
  return {
    matched: !unavailable && maximum !== undefined && maximum >= threshold,
    maximum,
    unavailable
  };
}

async function claimSubmission(submissionId: string) {
  const updated = await prisma.kycSubmission.updateMany({
    where: {
      id: submissionId,
      status: "PENDING",
      screeningStatus: "QUEUED",
      consentAt: { not: null }
    },
    data: {
      screeningStatus: "PROCESSING",
      screeningFindings: { startedAt: new Date().toISOString() }
    }
  });
  return updated.count === 1;
}

async function saveResult(
  submissionId: string,
  status: "CLEAR" | "REVIEW_REQUIRED",
  findings: ScreeningFinding[],
  metrics: Record<string, Record<string, string | number>>,
  selfieSimilarity: number | undefined,
  template: { userId: string; encrypted: Buffer } | undefined
) {
  const result: Prisma.InputJsonObject = {
    signals: findings,
    images: metrics,
    ...(selfieSimilarity === undefined
      ? {}
      : { selfieSimilarity: Number(selfieSimilarity.toFixed(4)) })
  };
  await prisma.$transaction(async (tx) => {
    const updated = await tx.kycSubmission.updateMany({
      where: { id: submissionId, status: "PENDING", screeningStatus: "PROCESSING" },
      data: { screeningStatus: status, screeningFindings: result }
    });
    if (!updated.count) return;
    if (template) {
      await tx.kycFaceTemplate.createMany({
        data: [{
          submissionId,
          userId: template.userId,
          encryptedEmbedding: new Uint8Array(template.encrypted),
          encryptionKeyVersion: ENCRYPTION_KEY_VERSION,
          modelVersion: MODEL_VERSION
        }],
        skipDuplicates: true
      });
    }
    await tx.kycAuditLog.create({
      data: {
        submissionId,
        actorType: "SYSTEM",
        event: "SCREENING_COMPLETED",
        details: { screeningStatus: status, findingCount: findings.length },
        ipAddress: "system"
      }
    });
  });
}

async function markForManualReview(submissionId: string) {
  await prisma.$transaction(async (tx) => {
    const updated = await tx.kycSubmission.updateMany({
      where: { id: submissionId, status: "PENDING", screeningStatus: "PROCESSING" },
      data: {
        screeningStatus: "REVIEW_REQUIRED",
        screeningFindings: { signals: [{ code: "analysis_unavailable" }] }
      }
    });
    if (!updated.count) return;
    await tx.kycAuditLog.create({
      data: {
        submissionId,
        actorType: "SYSTEM",
        event: "SCREENING_FALLBACK_TO_MANUAL_REVIEW",
        details: { reason: "analysis_unavailable" },
        ipAddress: "system"
      }
    });
  });
}

async function analyzeSubmission(submissionId: string) {
  const submission = await prisma.kycSubmission.findUnique({
    where: { id: submissionId },
    select: {
      id: true,
      userId: true,
      consentAt: true,
      evidence: {
        where: { uploadStatus: "UPLOADED", deletedAt: null },
        select: {
          id: true,
          type: true,
          objectKey: true,
          contentType: true,
          sizeBytes: true,
          checksumSha256: true
        }
      }
    }
  });
  if (!submission?.consentAt) throw new Error("biometric_consent_missing");
  const front = submission.evidence.find((item) => item.type === "ID_FRONT");
  const selfie = submission.evidence.find((item) => item.type === "SELFIE");
  if (!front || !selfie) throw new Error("required_evidence_missing");

  const [thresholds, sessions, key] = await Promise.all([
    loadThresholds(),
    getModelSessions(),
    Promise.resolve(encryptionKey())
  ]);
  const evidenceEntries = await Promise.all(
    submission.evidence.map(async (item) => [item, await readEvidence(item)] as const)
  );
  const findings: ScreeningFinding[] = [];
  const metrics: Record<string, Record<string, string | number>> = {};
  const embeddings: Partial<Record<"ID_FRONT" | "SELFIE", Float32Array>> = {};

  for (const [item, bytes] of evidenceEntries) {
    const image = await decodeImage(bytes, item.contentType);
    const quality = qualityFindings(item.type, image, thresholds.minQuality);
    findings.push(...quality.findings);
    const faces = await detectFaces(image, sessions.detector);
    metrics[item.type] = {
      format: image.format,
      width: image.width,
      height: image.height,
      blurVariance: Number(image.blurVariance.toFixed(2)),
      underexposedFraction: Number(image.underexposedFraction.toFixed(4)),
      overexposedFraction: Number(image.overexposedFraction.toFixed(4)),
      qualityScore: Number(quality.score.toFixed(4)),
      faceCount: faces.length
    };
    if (item.type === "ID_FRONT" || item.type === "SELFIE") {
      if (faces.length !== 1) {
        findings.push({ code: "face_count_not_one", evidenceType: item.type });
        continue;
      }
      const face = faces[0];
      if (!visibleFace(face, image)) {
        findings.push({ code: "face_not_fully_visible", evidenceType: item.type });
        continue;
      }
      embeddings[item.type] = await faceEmbedding(image, face, sessions.recognizer);
    } else if (faces.length > 1) {
      findings.push({ code: "multiple_faces_detected", evidenceType: item.type });
    }
  }

  let selfieSimilarity: number | undefined;
  if (embeddings.ID_FRONT && embeddings.SELFIE) {
    selfieSimilarity = cosineSimilarity(embeddings.ID_FRONT, embeddings.SELFIE);
    if (selfieSimilarity < thresholds.selfieMatch) findings.push({ code: "selfie_match_below_threshold" });
  } else {
    findings.push({ code: "face_similarity_unavailable" });
  }

  let template: { userId: string; encrypted: Buffer } | undefined;
  if (embeddings.SELFIE) {
    const duplicate = await findDuplicate(
      embeddings.SELFIE,
      submission.userId,
      submission.id,
      key,
      thresholds.duplicateMatch
    );
    if (duplicate.matched) {
      findings.push({
        code: "possible_duplicate_face_match",
        ...(duplicate.maximum === undefined ? {} : { similarity: Number(duplicate.maximum.toFixed(4)) })
      });
    }
    if (duplicate.unavailable) findings.push({ code: "duplicate_match_unavailable" });
    template = {
      userId: submission.userId,
      encrypted: encodeFaceTemplate(embeddings.SELFIE, key, submission.userId, submission.id)
    };
  }
  const screeningStatus = findings.length ? "REVIEW_REQUIRED" : "CLEAR";
  await saveResult(submission.id, screeningStatus, findings, metrics, selfieSimilarity, template);
}

export async function screenKycSubmission(submissionId: string) {
  let claimed = false;
  try {
    claimed = await claimSubmission(submissionId);
    if (!claimed) return;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const timedOut = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => reject(new Error("KYC screening exceeded its execution budget")), SCREENING_TIMEOUT_MS);
    });
    try {
      await Promise.race([analyzeSubmission(submissionId), timedOut]);
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  } catch {
    if (claimed) {
      try {
        await markForManualReview(submissionId);
      } catch {
        console.error("Could not save KYC manual-review fallback", { submissionId });
      }
    }
    console.error("KYC screening routed to manual review", { submissionId });
  }
}
