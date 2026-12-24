import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser, type AuthenticatedUser } from "@/lib/auth";

export async function requirePageUser(returnPath: string): Promise<AuthenticatedUser> {
  const token = (await cookies()).get("duys_session")?.value;
  const user = token ? await getSessionUser(token) : null;
  if (!user) {
    redirect(`/auth?next=${encodeURIComponent(returnPath)}`);
  }

  export async function requireAdminPageUser(returnPath: string): Promise<AuthenticatedUser> {
    const token = (await cookies()).get("duys_session")?.value;
    const user = token ? await getSessionUser(token) : null;
    if (!user) {
      redirect(`/admin/login?next=${encodeURIComponent(returnPath)}`);
    }
    if (user.role !== "SUPER_ADMIN" && user.role !== "OPS_MODERATOR") {
      redirect("/admin/login");
    }
    return user;
  }
  return user;
}
