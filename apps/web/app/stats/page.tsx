import type { Metadata } from "next";
import { PageIntro } from "../../components/page-ui";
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
      <PageIntro eyebrow="Community" title="Stats" description="Community activity and top rankings." />
      <LeaderboardBoard
        refreshMinutes={config.leaderboard_refresh_interval_minutes ?? 15}
        initialMetric={config.country_ranking_metric === "AVERAGE_PER_USER" ? "AVERAGE_PER_USER" : "TOTAL_MINED"}
      />
    </div>
  );
}
