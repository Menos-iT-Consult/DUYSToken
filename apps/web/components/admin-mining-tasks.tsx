"use client";

import { useEffect, useState, type FormEvent } from "react";
import { SiteIcon } from "./page-ui";

const taskTypes = [
  ["FOLLOW_ACCOUNT", "Follow an account"],
  ["READ_POST", "Read a post"],
  ["REACT_TO_POST", "React to a post"],
  ["SHARE_POST", "Share a post"]
] as const;

type TaskType = (typeof taskTypes)[number][0];
type MiningTask = {
  id: string;
  title: string;
  description: string;
  type: TaskType;
  referenceUrl: string;
  rewardAmount: string;
  isOpen: boolean;
  completionCount: number;
};
type TaskForm = Pick<MiningTask, "title" | "description" | "type" | "referenceUrl" | "rewardAmount">;

const emptyForm: TaskForm = {
  title: "",
  description: "",
  type: "FOLLOW_ACCOUNT",
  referenceUrl: "",
  rewardAmount: "1"
};

async function jsonResponse(response: Response) {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error?.message ?? "The request failed.");
  return body;
}

export function AdminMiningTasks() {
  const [tasks, setTasks] = useState<MiningTask[]>([]);
  const [form, setForm] = useState<TaskForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadTasks() {
    setLoading(true);
    setError("");
    try {
      const body = await jsonResponse(await fetch("/api/admin/tasks", { cache: "no-store" }));
      setTasks(body.tasks);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load mining tasks.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTasks();
  }, []);

  function edit(task: MiningTask) {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description,
      type: task.type,
      referenceUrl: task.referenceUrl,
      rewardAmount: task.rewardAmount
    });
    setError("");
    setNotice("");
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("form");
    setError("");
    setNotice("");
    try {
      await jsonResponse(await fetch(editingId ? `/api/admin/tasks/${editingId}` : "/api/admin/tasks", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      }));
      setNotice(editingId ? "Task updated." : "Task created.");
      resetForm();
      await loadTasks();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this task.");
    } finally {
      setBusy("");
    }
  }

  async function toggleTask(task: MiningTask) {
    setBusy(task.id);
    setError("");
    setNotice("");
    try {
      await jsonResponse(await fetch(`/api/admin/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOpen: !task.isOpen })
      }));
      setNotice(`Task ${task.isOpen ? "closed" : "opened"}.`);
      await loadTasks();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update this task.");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="admin-task-workspace">
      <form className="admin-task-form panel" onSubmit={(event) => void saveTask(event)}>
        <h2>{editingId ? "Edit mining task" : "Create mining task"}</h2>
        <label>
          Task title
          <input required minLength={3} maxLength={120} value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} />
        </label>
        <label>
          Instructions
          <textarea required minLength={3} maxLength={1000} rows={3} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} />
        </label>
        <label>
          Task action
          <select value={form.type} onChange={(event) => setForm((value) => ({ ...value, type: event.target.value as TaskType }))}>
            {taskTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>
          Reference link
          <input required type="url" maxLength={2048} placeholder="https://…" value={form.referenceUrl} onChange={(event) => setForm((value) => ({ ...value, referenceUrl: event.target.value }))} />
        </label>
        <label>
          Reward in DUYS
          <input required type="number" min="0.00000001" step="0.00000001" value={form.rewardAmount} onChange={(event) => setForm((value) => ({ ...value, rewardAmount: event.target.value }))} />
        </label>
        <p className="panel-footnote">Completion credits the configured reward after the submitted URL matches this HTTPS reference link. The app does not independently verify the social action.</p>
        {error && <p className="auth-error" role="alert">{error}</p>}
        {notice && <p className="kyc-notice" role="status">{notice}</p>}
        <div className="admin-task-actions">
          <button className="button button-primary" type="submit" disabled={busy !== ""}>{busy === "form" ? "Saving…" : editingId ? "Save changes" : "Create task"}</button>
          {editingId && <button className="button button-secondary" type="button" disabled={busy !== ""} onClick={resetForm}>Cancel edit</button>}
        </div>
      </form>

      <div className="admin-task-list">
        <div className="admin-task-list-heading">
          <h2>Published and closed tasks</h2>
          <button className="button button-small button-secondary" type="button" onClick={() => void loadTasks()} disabled={loading}>Refresh</button>
        </div>
        {loading ? <section className="panel">Loading tasks…</section> : tasks.length === 0 ? (
          <section className="panel"><div className="empty-state"><span className="empty-icon"><SiteIcon name="tasks" /></span><h3>No mining tasks yet</h3><p>Create a task above to publish it to users.</p></div></section>
        ) : tasks.map((task) => (
          <article className="admin-task-card panel" key={task.id}>
            <div className="admin-task-card-heading">
              <div>
                <span className={`kyc-badge ${task.isOpen ? "kyc-badge-green" : "kyc-badge-amber"}`}>{task.isOpen ? "Open" : "Closed"}</span>
                <h3>{task.title}</h3>
                <p>{taskTypes.find(([value]) => value === task.type)?.[1]} · {task.rewardAmount} DUYS · {task.completionCount} completions</p>
              </div>
              <a href={task.referenceUrl} target="_blank" rel="noreferrer">Open reference</a>
            </div>
            <p>{task.description}</p>
            <div className="admin-task-actions">
              <button className="button button-small button-secondary" type="button" onClick={() => edit(task)}>Edit</button>
              <button className={`button button-small ${task.isOpen ? "button-secondary" : "button-primary"}`} type="button" disabled={busy === task.id} onClick={() => void toggleTask(task)}>
                {busy === task.id ? "Saving…" : task.isOpen ? "Close task" : "Open task"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
