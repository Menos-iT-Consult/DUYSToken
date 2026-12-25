import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageIntro, Panel, EmptyState } from "../../../components/page-ui";
import { requireAdminPageUser } from "../../../lib/page-auth";
import { prisma } from "../../../lib/prisma";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Claims monitor" };

export default async function AdminClaimsPage() {
  const user = await requireAdminPageUser("/admin/claims");
  if (user.role !== "OPS_MODERATOR" && user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const claims = await prisma.claimTransaction.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 100,
    include: { user: { select: { email: true, displayName: true } } }
  });

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Restricted operations" title="Claims monitor" description="Review claim signatures and processing status. Use the platform claim API for execution." />
      <Panel title="Recent claim transactions" description={`${claims.length} most recent records`}>
        {claims.length === 0 ? (
          <EmptyState icon="claims" title="No claim transactions" description="Signed claims will appear here after an eligible account prepares one." />
        ) : (
          <div className="detail-list">
            {claims.map((claim) => (
              <div className="detail-row" key={claim.id}>
                <div>
                  <strong>{claim.user.displayName || claim.user.email}</strong>
                  <small>{claim.walletAddress}</small>
                </div>
                <div>
                  <strong>{claim.amount.toFixed(8)} DUYS</strong>
                  <small>{claim.status} · {claim.createdAt.toLocaleString()}</small>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
