import type { Metadata } from "next";
import { KycReviewQueue } from "../../../components/kyc-review-queue";
import { PageIntro } from "../../../components/page-ui";

export const metadata: Metadata = { title: "KYC review queue" };

export default function KycReviewPage() {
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
