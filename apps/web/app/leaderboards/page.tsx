import type { Metadata } from "next";
import { PageIntro } from "../../components/page-ui";
import { LeaderboardBoard } from "../../components/leaderboard-board";
import { getSystemConfig } from "../../lib/system-config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Leaderboards" };

export default async function LeaderboardsPage() {
  const config = await getSystemConfig();

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Community" title="Leaderboards" description="See top members and country rankings." />
      <LeaderboardBoard
        refreshMinutes={config.leaderboard_refresh_interval_minutes ?? 15}
        initialMetric={config.country_ranking_metric === "AVERAGE_PER_USER" ? "AVERAGE_PER_USER" : "TOTAL_MINED"}
      />
    </div>
  );
}
