import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser, type AuthenticatedUser } from "@/lib/auth";

export async function requirePageUser(returnPath: string): Promise<AuthenticatedUser> {
  const token = (await cookies()).get("duys_session")?.value;
  const user = token ? await getSessionUser(token) : null;
  if (!user) {
    redirect(`/auth?next=${encodeURIComponent(returnPath)}`);
  }
  return user;
}
