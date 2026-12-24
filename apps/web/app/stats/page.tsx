import type { Metadata } from "next";
import { PageIntro, RewardsDisclosure } from "../../components/page-ui";
import { LeaderboardBoard } from "../../components/leaderboard-board";
import { getSystemConfig } from "../../lib/system-config";
import { requirePageUser } from "../../lib/page-auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Stats" };

export default async function StatsPage() {
  await requirePageUser("/stats");
  const config = await getSystemConfig();

  return (
    <div className="page-stack stats-page">
      <PageIntro eyebrow="Community statistics" title="Stats" description="Active users, global mining activity, growth, and top community members." />
      <LeaderboardBoard
        refreshMinutes={config.leaderboard_refresh_interval_minutes ?? 15}
        initialMetric={config.country_ranking_metric === "AVERAGE_PER_USER" ? "AVERAGE_PER_USER" : "TOTAL_MINED"}
      />
      <RewardsDisclosure />
    </div>
  );
}
