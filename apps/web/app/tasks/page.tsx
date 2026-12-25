import type { Metadata } from "next";
import { MiningTaskBoard } from "../../components/mining-task-board";
import { PageIntro, Panel, RewardsDisclosure } from "../../components/page-ui";
import { requirePageUser } from "../../lib/page-auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Community tasks" };

export default async function TasksPage() {
  await requirePageUser("/tasks");

  return (
    <div className="page-stack">
      <PageIntro
        eyebrow="Community"
        title="Community tasks"
        description="Browse administrator-published tasks, submit the matching reference link, and follow your server-recorded rewards."
      />
      <Panel title="Available tasks" description="Complete tasks at your own pace; each task can only be rewarded once.">
        <MiningTaskBoard />
      </Panel>
      <RewardsDisclosure />
    </div>
  );
}
