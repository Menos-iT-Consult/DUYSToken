import type { Metadata } from "next";
import { EmptyState, PageIntro, Panel, RewardsDisclosure } from "../../components/page-ui";
import { getSystemConfig } from "../../lib/system-config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Leaderboards" };

function formatMetric(value: string | undefined) {
  if (value === "AVERAGE_PER_USER") return "Average tracked rewards per user";
  if (value === "TOTAL_MINED") return "Total tracked rewards";
  return "Not available";
}

export default async function LeaderboardsPage() {
  const config = await getSystemConfig();

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Community rankings" title="Celebrate the people behind the progress." description="Leaderboards highlight community activity using server-verified records. Personal rankings are not available in this companion view yet." />
      <div className="leaderboard-summary">
        <div><span className="eyebrow">Individual ranking</span><strong>Server-verified</strong><small>Based on account records</small></div>
        <div><span className="eyebrow">Country ranking metric</span><strong>{formatMetric(config.country_ranking_metric)}</strong><small>Current server configuration</small></div>
        <div><span className="eyebrow">Ranking window</span><strong>{config.leaderboard_top_n === undefined ? "Not available" : `Up to ${config.leaderboard_top_n.toLocaleString()} entries`}</strong><small>Configured display limit</small></div>
      </div>
      <div className="content-grid">
        <Panel title="Community leaderboard" description="Individual activity is ranked from verified server records.">
          <EmptyState icon="✳" title="Rankings are not connected here" description="Live individual rankings will appear when the leaderboard data source is available." />
        </Panel>
        <Panel title="Country leaderboard" description="Country totals follow the metric configured by the platform.">
          <EmptyState icon="◎" title="Country rankings are not connected here" description="Country-level data is unavailable in this companion view." />
        </Panel>
      </div>
      <p className="refresh-note">Leaderboard refresh interval: {config.leaderboard_refresh_interval_minutes === undefined ? "Not available" : `${config.leaderboard_refresh_interval_minutes.toLocaleString()} minutes`}. Rankings are informational and may be updated or corrected.</p>
      <RewardsDisclosure />
    </div>
  );
}
