import { useCallback, useEffect, useState } from "react";
import { api, ApiRecord } from "../../lib/api";
import { Button, Card, Metric, Notice, PageHeader, Screen, Text } from "../../components/ui";

function display(value: unknown, fallback: string) {
  if (typeof value === "number") return value.toLocaleString();
  if (typeof value === "string" && value.trim()) return value;
  return fallback;
}

export default function DashboardScreen() {
  const [data, setData] = useState<ApiRecord | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setError("");
      setData(await api.dashboard());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load your dashboard.");
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function changeSession(action: "start" | "claim") {
    setBusy(true);
    setError("");
    try {
      const result = action === "start" ? await api.startSession() : await api.claimSession();
      setData(result);
      await refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not update your session.");
    } finally {
      setBusy(false);
    }
  }

  const active = data?.active === true || data?.status === "ACTIVE";
  const claimReady = data?.availableToClaim === true || data?.status === "READY_TO_CLAIM";
  return (
    <Screen>
      <PageHeader title="Your rewards" subtitle="A clear view of your server-tracked community session." />
      <Notice>
        Rewards are calculated and recorded on DUYS servers. Your phone does not mine cryptocurrency or generate tokens.
      </Notice>
      <Card>
        <Text variant="eyebrow">{active ? "SESSION ACTIVE" : "SESSION STATUS"}</Text>
        <Text variant="title">{active ? "Your session is running" : "Ready when you are"}</Text>
        <Text variant="body">
          {active
            ? "The server is tracking your eligible rewards. Your balance updates from verified server activity."
            : claimReady
              ? "Your server-tracked session is complete. Claim its reward to update your account balance."
            : "Start a rewards session to let the server track eligible activity."}
        </Text>
        <Button
          label={busy ? "Updating..." : active ? "Session in progress" : claimReady ? "Claim session reward" : "Start session"}
          onPress={() => void changeSession(claimReady ? "claim" : "start")}
          disabled={busy || active}
        />
      </Card>
      <Card>
        <Text variant="eyebrow">ACCOUNT SNAPSHOT</Text>
        <Text>DUYS balance · {display(data?.balance, "—")}</Text>
        <Text>Session status · {display(data?.status, data ? "Inactive" : "Not connected")}</Text>
        <Text>Session ends · {display(data?.endsAt, "—")}</Text>
        <Text>Verified balance · {display(data?.verifiedBalance, "—")}</Text>
      </Card>
      <Card style={{ flexDirection: "row", gap: 10 }}>
        <Metric label="Total rewards" value={display(data?.totalRewards, "—")} />
        <Metric label="Current rate" value={display(data?.ratePerHour, "—")} />
      </Card>
      {error ? <Text style={{ color: "#ff9b91" }}>{error}</Text> : null}
      <Button label="Refresh account" kind="secondary" onPress={() => void refresh()} />
    </Screen>
  );
}
