import type { Metadata } from "next";
import { AdminMiningTasks } from "../../../components/admin-mining-tasks";
import { PageIntro } from "../../../components/page-ui";
import { redirect } from "next/navigation";
import { requireAdminPageUser } from "../../../lib/page-auth";

export const metadata: Metadata = { title: "Mining tasks" };

export default async function AdminMiningTasksPage() {
  const user = await requireAdminPageUser("/admin/tasks");
  if (user.role !== "SUPER_ADMIN") redirect("/admin");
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
