import { randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, jsonError, readJson } from "@/lib/api";
import { createEvidenceUploadUrl, inspectEvidence } from "@/lib/kyc-storage";

const photoSchema = z.object({
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  sizeBytes: z.number().int().positive().max(5 * 1024 * 1024),
  checksumSha256: z.string().regex(/^[a-fA-F0-9]{64}$/)
});

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    const profile = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { profilePhotoKey: true }
    });
    return Response.json({ profilePhotoKey: profile.profilePhotoKey });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const input = photoSchema.parse(await readJson(request));
    const key = `profile/${user.id}/${randomUUID()}.${input.contentType === "image/png" ? "png" : input.contentType === "image/webp" ? "webp" : "jpg"}`;
    const checksum = input.checksumSha256.toLowerCase();
    const uploadUrl = await createEvidenceUploadUrl({
      key,
      contentType: input.contentType,
      contentLength: input.sizeBytes,
      checksumSha256: checksum,
      expiresIn: 300
    });
    return Response.json({ key, uploadUrl, requiredHeaders: { "Content-Type": input.contentType, "x-amz-meta-sha256": checksum } });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser(request);
    const input = z.object({
      key: z.string().startsWith(`profile/${user.id}/`).max(512),
      contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
      sizeBytes: z.number().int().positive().max(5 * 1024 * 1024)
    }).parse(await readJson(request));
    const stored = await inspectEvidence(input.key);
    if (stored.contentLength !== input.sizeBytes || stored.contentType !== input.contentType) {
      throw new ApiError(400, "Uploaded profile photo did not match the signed upload", "profile_photo_mismatch");
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { profilePhotoKey: input.key }
    });
    return Response.json({ profilePhotoKey: input.key });
  } catch (error) {
    return jsonError(error);
  }
}
