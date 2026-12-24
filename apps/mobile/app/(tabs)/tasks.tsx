import { useCallback, useEffect, useState } from "react";
import { Linking } from "react-native";
import { api, ApiRecord } from "../../lib/api";
import { Button, Card, Field, Notice, PageHeader, Screen, Text } from "../../components/ui";

type MiningTask = {
  id: string;
  title: string;
  description: string;
  type: string;
  referenceUrl: string;
  rewardAmount: string;
  completed: boolean;
};

function isRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseTasks(value: ApiRecord): MiningTask[] {
  if (!Array.isArray(value.tasks)) throw new Error("The server returned an invalid task list.");
  return value.tasks.map((entry) => {
    if (
      !isRecord(entry) ||
      typeof entry.id !== "string" ||
      typeof entry.title !== "string" ||
      typeof entry.description !== "string" ||
      typeof entry.type !== "string" ||
      typeof entry.referenceUrl !== "string" ||
      typeof entry.rewardAmount !== "string" ||
      typeof entry.completed !== "boolean"
    ) {
      throw new Error("The server returned an invalid mining task.");
    }
    return {
      id: entry.id,
      title: entry.title,
      description: entry.description,
      type: entry.type,
      referenceUrl: entry.referenceUrl,
      rewardAmount: entry.rewardAmount,
      completed: entry.completed
    };
  });
}

export default function TasksScreen() {
  const [tasks, setTasks] = useState<MiningTask[]>([]);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setTasks(parseTasks(await api.tasks()));
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load mining tasks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function openReference(url: string) {
    try {
      await Linking.openURL(url);
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : "Could not open the task reference.");
    }
  }

  async function submit(task: MiningTask) {
    setBusy(task.id);
    setError("");
    setNotice("");
    try {
      const submittedUrl = links[task.id]?.trim();
      if (!submittedUrl) throw new Error("Paste the reference link after completing the task.");
      const result = await api.completeTask(task.id, submittedUrl);
      setNotice(`Task completed. Reward credited: ${String(result.rewardAmount ?? task.rewardAmount)} DUYS.`);
      await refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not submit this task.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen>
      <PageHeader title="Community tasks" subtitle="Complete a task, then submit its exact administrator reference link." />
      <Notice>
        The server checks that your submitted link matches the task reference and prevents duplicate rewards. Link matching does not independently verify the social action.
      </Notice>
      {tasks.map((task) => (
        <Card key={task.id}>
          <Text variant="eyebrow">{task.type.replaceAll("_", " ")}</Text>
          <Text variant="title">{task.title}</Text>
          <Text variant="body">{task.description}</Text>
          <Text style={{ color: "#b9f568", fontWeight: "800" }}>Reward · {task.rewardAmount} DUYS</Text>
          {task.completed ? (
            <Text style={{ color: "#b9f568", fontWeight: "700" }}>Completed</Text>
          ) : (
            <>
              <Button label="Open task reference" kind="secondary" onPress={() => void openReference(task.referenceUrl)} />
              <Field
                label="Paste the exact reference link"
                value={links[task.id] ?? ""}
                onChangeText={(text) => setLinks((previous) => ({ ...previous, [task.id]: text }))}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
              <Button
                label={busy === task.id ? "Submitting..." : "Submit completed task"}
                onPress={() => void submit(task)}
                disabled={busy !== null}
              />
            </>
          )}
        </Card>
      ))}
      {!loading && tasks.length === 0 && (
        <Card><Text variant="title">No open tasks</Text><Text variant="body">New community tasks will appear here when available.</Text></Card>
      )}
      {error ? <Text style={{ color: "#ff9b91" }}>{error}</Text> : null}
      {notice ? <Text style={{ color: "#b9f568" }}>{notice}</Text> : null}
      <Button label={loading ? "Loading tasks..." : "Refresh tasks"} kind="secondary" onPress={() => void refresh()} disabled={loading || busy !== null} />
    </Screen>
  );
}
