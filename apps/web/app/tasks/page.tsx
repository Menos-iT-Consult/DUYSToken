import type { Metadata } from "next";
import { MiningTaskBoard } from "../../components/mining-task-board";
import { PageIntro, Panel } from "../../components/page-ui";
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
        description="Complete community tasks and track eligible rewards."
      />
      <Panel title="Available tasks">
        <MiningTaskBoard />
      </Panel>
    </div>
  );
}
