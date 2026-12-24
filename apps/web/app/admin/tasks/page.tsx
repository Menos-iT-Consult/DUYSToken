import type { Metadata } from "next";
import { AdminMiningTasks } from "../../../components/admin-mining-tasks";
import { PageIntro } from "../../../components/page-ui";

export const metadata: Metadata = { title: "Mining tasks" };

export default function AdminMiningTasksPage() {
  return (
    <div className="page-stack">
      <PageIntro
        eyebrow="Restricted operations"
        title="Mining tasks"
        description="Publish follow, read, react, or share tasks and set each task's reward. Only a super administrator can edit these settings."
      />
      <AdminMiningTasks />
    </div>
  );
}
