import type { Metadata } from "next";
import { KycReviewQueue } from "../../../components/kyc-review-queue";
import { PageIntro } from "../../../components/page-ui";
import { redirect } from "next/navigation";
import { requireAdminPageUser } from "../../../lib/page-auth";

export const metadata: Metadata = { title: "KYC review queue" };

export default async function KycReviewPage() {
  const user = await requireAdminPageUser("/admin/kyc");
  if (user.role !== "OPS_MODERATOR" && user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return (
    <div className="page-stack">
      <PageIntro
        eyebrow="Restricted operations"
        title="KYC review queue"
        description="Automated screening is a signal only. Review each applicant's evidence and make a human decision with a reason."
      />
      <KycReviewQueue />
    </div>
  );
}
