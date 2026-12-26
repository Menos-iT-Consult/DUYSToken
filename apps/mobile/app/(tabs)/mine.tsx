import { useCallback, useEffect, useState } from "react";
import { DeviceEventEmitter, View } from "react-native";
import { formatMiningRate, MINING_RESTART_AFTER_HOURS } from "@duys/shared";
import { api, ApiRecord } from "../../lib/api";
import { Card, Screen, Text, colors } from "../../components/ui";

export default function MineScreen() {
  const [data, setData] = useState<ApiRecord | null>(null);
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

  useEffect(() => {
    void refresh();
    const statusTimer = setInterval(() => void refresh(), 30000);
    const subscription = DeviceEventEmitter.addListener("duys:mining-updated", () => void refresh());
    return () => {
      clearInterval(statusTimer);
      subscription.remove();
    };
  }, [refresh]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const active = data?.active === true || data?.status === "ACTIVE";
  const ready = data?.availableToClaim === true || data?.status === "READY_TO_CLAIM";
  const end = typeof data?.endsAt === "string" ? new Date(data.endsAt).getTime() : 0;
  const started = typeof data?.sessionStartedAt === "string" ? new Date(data.sessionStartedAt).getTime() : 0;
  const remaining = active && end > now ? Math.max(0, end - now) : 0;
  const time = `${Math.floor(remaining / 3600000).toString().padStart(2, "0")}:${Math.floor((remaining % 3600000) / 60000).toString().padStart(2, "0")}:${Math.floor((remaining % 60000) / 1000).toString().padStart(2, "0")}`;
  const balance = typeof data?.balance === "string" ? Number(data.balance) : 0;
  const rate = typeof data?.ratePerHour === "string" ? Number(data.ratePerHour) : 0;
  const rateValue = typeof data?.ratePerHour === "string" || typeof data?.ratePerHour === "number"
    ? data.ratePerHour
    : "0";
  const sessionTimeLeft = active ? time : ready ? "Ready to claim" : "Inactive";
  const liveBalance = active && started
    ? balance + rate * Math.max(0, now - started) / 3600000
    : balance;

  return (
    <Screen>
      <Text variant="eyebrow">SERVER-TRACKED MINING</Text>
      <Text variant="title">Mine</Text>
      <View style={{ backgroundColor: "#182a82", borderRadius: 26, padding: 22, alignItems: "center" }}>
        <Text variant="eyebrow" style={{ color: "#b9c6ff" }}>CURRENT SESSION</Text>
        <Text numberOfLines={1} style={{ color: "#fff", fontSize: 34, lineHeight: 40, fontWeight: "900", marginVertical: 12 }}>
          {active ? time : ready ? "READY" : "INACTIVE"}
        </Text>
        <Text variant="body" style={{ color: "#d8e0ff", textAlign: "center" }}>
          {active
            ? "Your server session is running."
            : ready
              ? "Tap Mine in the bottom navigation to claim your reward and continue."
              : "Tap Mine in the bottom navigation to start server-tracked earnings."}
        </Text>
      </View>
      {active && (
        <Card>
          <Text variant="eyebrow">SESSION TIMING</Text>
          <Text variant="body">
            {data?.restartEligible === true
              ? `Your ${MINING_RESTART_AFTER_HOURS}-hour restart is ready. Tap Mine in the bottom navigation to restart.`
              : `The Mine button in the bottom navigation becomes ready to restart after ${MINING_RESTART_AFTER_HOURS} hours.`}
          </Text>
        </Card>
      )}
      <Card>
        <Text variant="eyebrow">BALANCE</Text>
        <Text numberOfLines={2} style={{ width: "100%", fontSize: 24, fontWeight: "900" }}>{liveBalance.toFixed(8)} DUYS</Text>
        <Text variant="caption">Verified: {typeof data?.verifiedBalance === "string" ? data.verifiedBalance : "0"} DUYS</Text>
      </Card>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text variant="caption">Earning rate</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: "#b9f568", fontSize: 18, fontWeight: "900" }}>
              +{formatMiningRate(rateValue)} DUYS/h
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="caption">Time left</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={`Time left: ${sessionTimeLeft}`} style={{ color: "#b9f568", fontSize: 18, fontWeight: "900" }}>
              {sessionTimeLeft}
            </Text>
          </View>
        </View>
        <Text variant="caption">Epoch · {String(data?.epoch ?? 0)}</Text>
      </Card>
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
    </Screen>
  );
}
