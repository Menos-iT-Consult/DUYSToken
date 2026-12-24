import { z } from "zod";
import { jsonError, readJson } from "@/lib/api";
import { findOrCreateGoogleUser, verifyGoogleIdToken } from "@/lib/google-auth";
import { createSessionResponse } from "../session";

const googleSignInSchema = z.object({
  idToken: z.string().min(100).max(8192)
});

export async function POST(request: Request) {
  try {
    const input = googleSignInSchema.parse(await readJson(request));
    const identity = await verifyGoogleIdToken(input.idToken);
    const user = await findOrCreateGoogleUser(identity);
    return createSessionResponse(
      user,
      200,
      request.headers.get("x-duys-client") === "mobile"
    );
  } catch (error) {
    return jsonError(error);
  }
}
