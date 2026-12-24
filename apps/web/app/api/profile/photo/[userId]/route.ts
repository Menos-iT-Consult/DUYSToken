import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api";
import { createEvidenceReadUrl } from "@/lib/kyc-storage";

export async function GET(request: Request, context: { params: Promise<{ userId: string }> }) {
  try {
    const { userId } = await context.params;
    const profile = await prisma.user.findUnique({
      where: { id: userId, isBanned: false },
      select: { profilePhotoKey: true }
    });
    if (!profile?.profilePhotoKey) return new Response(null, { status: 404 });
    const url = await createEvidenceReadUrl(profile.profilePhotoKey, 300);
    return Response.redirect(url, 302);
  } catch (error) {
    return jsonError(error);
  }
}
