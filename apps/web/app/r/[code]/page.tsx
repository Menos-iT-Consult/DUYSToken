import { redirect } from "next/navigation";

export default async function ReferralRedirect({
  params
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const normalized = code.trim().toUpperCase();
  if (!normalized) redirect("/auth");
  redirect(`/auth?ref=${encodeURIComponent(normalized)}`);
}
