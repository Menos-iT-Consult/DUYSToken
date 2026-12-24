"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dispatchToast } from "./toast";

const taskLabels: Record<string, string> = {
  FOLLOW_ACCOUNT: "Follow an account",
  READ_POST: "Read a post",
  REACT_TO_POST: "React to a post",
  SHARE_POST: "Share a post"
};

type MiningTask = {
  id: string;
  title: string;
  description: string;
  type: string;
  referenceUrl: string;
  rewardAmount: string;
  completed: boolean;
  completedAt: string | null;
};

async function jsonResponse(response: Response) {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error?.message ?? "The request failed.");
  return body;
}

export function MiningTaskBoard() {
  const [tasks, setTasks] = useState<MiningTask[]>([]);
  const [verificationUrls, setVerificationUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [needsSignIn, setNeedsSignIn] = useState(false);

  async function loadTasks() {
    setLoading(true);
    setError("");
    try {
      const body = await jsonResponse(await fetch("/api/mining/tasks", { cache: "no-store" }));
      setTasks(body.tasks);
      setNeedsSignIn(false);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Could not load mining tasks.";
      setError(message);
      dispatchToast("error", message);
      setNeedsSignIn(message.toLowerCase().includes("authentication"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTasks();
  }, []);

  async function completeTask(task: MiningTask) {
    setBusy(task.id);
    setError("");
    setNotice("");
    try {
      const result = await jsonResponse(await fetch("/api/mining/tasks/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: task.id, verificationUrl: verificationUrls[task.id] ?? "" })
      }));
      setNotice(result.replay
        ? "This task was already completed."
        : `${result.rewardAmount} DUYS added to your ${result.creditedTo} balance.`);
      dispatchToast("success", result.replay ? "This task was already completed." : `${result.rewardAmount} DUYS reward added.`);
      await loadTasks();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Could not submit this task.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setBusy("");
    }
  }

  if (loading) return <p className="task-board-status">Loading tasks…</p>;
  if (needsSignIn) {
    return <p className="task-board-status">Sign in to view and complete mining tasks. <Link href="/auth?next=/dashboard">Sign in</Link></p>;
  }
  if (tasks.length === 0 && error) {
    return <p className="task-board-status" role="alert">{error} <button className="text-link" type="button" onClick={() => void loadTasks()}>Try again</button></p>;
  }
  if (tasks.length === 0) return <p className="task-board-status">There are no open mining tasks right now.</p>;

  return (
    <div className="mining-task-board">
      {error && <p className="auth-error" role="alert">{error}</p>}
      {notice && <p className="kyc-notice" role="status">{notice}</p>}
      <p className="panel-footnote">The submitted URL must match the admin-provided reference link. This link check does not independently confirm that the social action occurred. Rewards go to your verified balance if KYC is approved, or your unverified balance otherwise.</p>
      {tasks.map((task) => (
        <article className="mining-task-card" key={task.id}>
          <div className="mining-task-heading">
            <div>
              <span className="eyebrow">{taskLabels[task.type] ?? "Community task"}</span>
              <h3>{task.title}</h3>
            </div>
            <strong>+{task.rewardAmount} DUYS</strong>
          </div>
          <p>{task.description}</p>
          <a className="text-link" href={task.referenceUrl} target="_blank" rel="noreferrer">Open task reference</a>
          {task.completed ? (
            <span className="kyc-badge kyc-badge-green">Completed</span>
          ) : (
            <div className="mining-task-submit">
              <label>
                Verification link
                <input
                  type="url"
                  maxLength={2048}
                  placeholder="Paste the exact reference link after completing the task"
                  value={verificationUrls[task.id] ?? ""}
                  onChange={(event) => setVerificationUrls((previous) => ({ ...previous, [task.id]: event.target.value }))}
                />
              </label>
              <button className="button button-small button-primary" type="button" disabled={busy === task.id} onClick={() => void completeTask(task)}>
                {busy === task.id ? "Checking…" : "Submit task"}
              </button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
