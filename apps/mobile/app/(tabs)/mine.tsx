import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { api, ApiRecord } from "../../lib/api";
import { Button, Card, Screen, Text } from "../../components/ui";

export default function MineScreen() {
  const [data, setData] = useState<ApiRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());

  const refresh = useCallback(async () => {
    try {
      setData(await api.dashboard());
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load mining.");
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  async function change(action: "start" | "claim") {
    setBusy(true);
    setError("");
    try {
      await (action === "start"
        ? api.startSession()
        : api.claimSession(data?.restartEligible === true || ready));
      await refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not update mining.");
    } finally {
      setBusy(false);
    }
  }

  const active = data?.active === true || data?.status === "ACTIVE";
  const ready = data?.availableToClaim === true || data?.status === "READY_TO_CLAIM";
  const end = typeof data?.endsAt === "string" ? new Date(data.endsAt).getTime() : 0;
  const remaining = active && end > now ? Math.max(0, end - now) : 0;
  const time = `${Math.floor(remaining / 3600000).toString().padStart(2, "0")}:${Math.floor((remaining % 3600000) / 60000).toString().padStart(2, "0")}:${Math.floor((remaining % 60000) / 1000).toString().padStart(2, "0")}`;

  return (
    <Screen>
      <Text variant="eyebrow">SERVER-TRACKED MINING</Text>
      <Text variant="title">Mine</Text>
      <View style={{ backgroundColor: "#182a82", borderRadius: 26, padding: 22, alignItems: "center" }}>
        <Text variant="eyebrow" style={{ color: "#b9c6ff" }}>CURRENT SESSION</Text>
        <Text style={{ color: "#fff", fontSize: 38, lineHeight: 44, fontWeight: "900", marginVertical: 12 }}>
          {active ? time : ready ? "READY" : "INACTIVE"}
        </Text>
        <Text variant="body" style={{ color: "#d8e0ff", textAlign: "center" }}>
          {active ? "Your server session is running." : ready ? "Your session reward is ready to claim." : "Start a session to begin server-tracked earnings."}
        </Text>
      </View>
      <Card>
        <Text variant="eyebrow">BALANCE</Text>
        <Text style={{ fontSize: 28, fontWeight: "900" }}>{typeof data?.balance === "string" ? data.balance : "0"} DUYS</Text>
        <Text variant="caption">Verified: {typeof data?.verifiedBalance === "string" ? data.verifiedBalance : "0"} DUYS</Text>
      </Card>
      <Card style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text variant="caption">Earning rate</Text>
          <Text style={{ color: "#b9f568", fontSize: 18, fontWeight: "900" }}>{typeof data?.ratePerHour === "string" ? data.ratePerHour : "0"} / h</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="caption">Epoch</Text>
          <Text style={{ color: "#b9f568", fontSize: 18, fontWeight: "900" }}>{String(data?.epoch ?? 0)}</Text>
        </View>
      </Card>
      {error ? <Text style={{ color: "#ff9b91" }}>{error}</Text> : null}
      <Button
        label={busy ? "Updating..." : data?.restartEligible === true ? "Restart 24-hour session" : active ? "Session running" : ready ? "Claim session reward" : "Start mining session"}
        onPress={() => void change(data?.restartEligible === true || ready ? "claim" : "start")}
        disabled={busy || (active && data?.restartEligible !== true)}
      />
    </Screen>
  );
}
