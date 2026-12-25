import { useCallback, useEffect, useState } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { api, ApiRecord } from "../../lib/api";
import { Button, Card, Metric, Notice, PageHeader, Screen, Text, VerifiedBadge } from "../../components/ui";

function display(value: unknown, fallback: string) {
  if (typeof value === "number") return value.toLocaleString();
  if (typeof value === "string" && value.trim()) return value;
  return fallback;
}

function isRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export default function DashboardScreen() {
  const [data, setData] = useState<ApiRecord | null>(null);
  const [profile, setProfile] = useState<ApiRecord | null>(null);
  const [rankings, setRankings] = useState<ApiRecord | null>(null);
  const [team, setTeam] = useState<ApiRecord[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());

  const refresh = useCallback(async () => {
    try {
      setError("");
      const [session, account, leaderboard] = await Promise.all([
        api.dashboard(),
        api.profile(),
        api.leaderboards()
      ]);
      const referralData = await api.referrals();
      setTeam(Array.isArray(referralData.referrals)
        ? referralData.referrals.filter((entry): entry is ApiRecord =>
            typeof entry === "object" && entry !== null
          )
        : []);
      setData(session);
      setProfile(isRecord(account.user) ? account.user : null);
      setRankings(leaderboard);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load your dashboard.");
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  async function changeSession(action: "start" | "claim") {
    setBusy(true);
    setError("");
    try {
      const result = action === "start"
        ? await api.startSession()
        : await api.claimSession(data?.restartEligible === true);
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
  const endsAt = typeof data?.endsAt === "string" ? new Date(data.endsAt).getTime() : 0;
  const remaining = active && endsAt > now ? Math.max(0, endsAt - now) : 0;
  const hours = Math.floor(remaining / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  const timeLeft = active
    ? `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
    : claimReady ? "Ready to claim" : "No active session";
  const individualRows = Array.isArray(rankings?.individuals)
    ? rankings.individuals.filter((entry): entry is ApiRecord =>
        typeof entry === "object" && entry !== null
      )
    : [];
  const globalRank = typeof profile?.id === "string"
    ? individualRows.find((entry) => entry.id === profile.id)?.rank
    : undefined;
  const liveBalance =
    active && typeof data?.balance === "string" && typeof data?.sessionStartedAt === "string"
      ? Number(data.balance) +
        Number(display(data.ratePerHour, "0")) *
        Math.max(0, now - new Date(data.sessionStartedAt).getTime()) / (60 * 60 * 1000)
      : typeof data?.balance === "string" ? Number(data.balance) : 0;
  return (
    <Screen>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Image
            source={typeof profile?.profilePhotoKey === "string"
              ? { uri: `${(process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "")}/api/profile/photo/${String(profile.id)}` }
              : { uri: `${(process.env.EXPO_PUBLIC_WEB_URL ?? "").replace(/\/+$/, "")}/avatar-placeholder.svg` }}
            style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "#eef1f8" }}
          />
          <View>
            <Text variant="caption">Good morning</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Text variant="title">{display(profile?.username, display(profile?.displayName, "DUYS member"))}</Text>
              {profile?.kycStatus === "APPROVED" && <VerifiedBadge size={16} />}
            </View>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open stats"
          onPress={() => router.push("/stats")}
          style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: "#244334", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 }}
        >
          {[0, 1, 2, 3].map((dot) => <View key={dot} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: "#b9f568" }} />)}
        </Pressable>
      </View>

      <View style={{ backgroundColor: "#182a82", borderRadius: 26, padding: 22, borderWidth: 1, borderColor: "#2d48a5" }}>
        <Text variant="eyebrow" style={{ color: "#b9c6ff" }}>CURRENT BALANCE</Text>
        <Text style={{ color: "#fff", fontSize: 42, lineHeight: 48, fontWeight: "900", marginTop: 8 }}>
          {liveBalance.toFixed(8)} DUYS
        </Text>
        <View style={{ height: 1, backgroundColor: "#ffffff22", marginVertical: 16 }} />
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View>
            <Text variant="caption" style={{ color: "#b9c6ff" }}>EARNING RATE</Text>
            <Text style={{ color: "#b9f568", fontSize: 20, fontWeight: "900" }}>
              +{display(data?.ratePerHour, "0")} DUYS/h
            </Text>
          </View>
        </View>
      </View>

      <View>
        <Text variant="title" style={{ marginBottom: 12 }}>Overview</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, paddingRight: 12 }}
        >
          <Card style={{ flex: 1, backgroundColor: "#17266f", borderColor: "#17266f", minHeight: 150 }}>
            <Text variant="eyebrow" style={{ color: "#b9c6ff" }}>AMBASSADOR · L17</Text>
            <Text style={{ fontSize: 30, fontWeight: "900" }}>{display(data?.taskCompletions, "0")}</Text>
            <Text variant="caption" style={{ color: "#d8e0ff" }}>Tasks completed</Text>
            <Text variant="caption" style={{ color: "#d8e0ff", marginTop: 8 }}>Referrals · {display(data?.taskCompletions, "0")}</Text>
          </Card>
          <Card style={{ flex: 1, backgroundColor: "#17266f", borderColor: "#17266f", minHeight: 150 }}>
            <Text variant="eyebrow" style={{ color: "#b9c6ff" }}>REFER</Text>
            <Text style={{ fontSize: 30, fontWeight: "900" }}>{globalRank ? `#${String(globalRank)}` : "-"}</Text>
            <Text variant="caption" style={{ color: "#d8e0ff" }}>Global rank</Text>
          </Card>
          <Card style={{ width: 220, backgroundColor: "#17266f", borderColor: "#17266f", minHeight: 150 }}>
            <Text variant="eyebrow" style={{ color: "#b9c6ff" }}>WEEKLY MINING</Text>
            <Text style={{ fontSize: 30, fontWeight: "900" }}>{display(data?.sessionClaims, "0")}</Text>
            <Text variant="caption" style={{ color: "#d8e0ff" }}>Sessions claimed</Text>
          </Card>
        </ScrollView>
      </View>

      <Pressable onPress={() => router.push("/(tabs)/team")} style={{ backgroundColor: "#2747c8", borderRadius: 18, padding: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flex: 1, gap: 5 }}>
          <Text variant="eyebrow" style={{ color: "#d8e0ff" }}>Invite friends</Text>
          <Text style={{ color: "#fff", fontWeight: "800", fontSize: 16 }}>Grow your team</Text>
        </View>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: "#2747c8", fontWeight: "900" }}>GO</Text>
        </View>
      </Pressable>

      <View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <Text variant="title">Team</Text>
          <Pressable onPress={() => router.push("/(tabs)/team")}><Text style={{ color: "#2747c8", fontWeight: "800" }}>More</Text></Pressable>
        </View>
        {team.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 12 }}>
            {team.map((member, index) => (
              <View key={typeof member.id === "string" ? member.id : `team-${index}`} style={{ width: 86, alignItems: "center" }}>
                <Image
                  source={{ uri: `${(process.env.EXPO_PUBLIC_WEB_URL ?? "").replace(/\/+$/, "")}/avatar-placeholder.svg` }}
                  style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: "#eef1f8", borderWidth: 3, borderColor: "#fff" }}
                />
                <Text numberOfLines={1} style={{ marginTop: 6, fontSize: 10, fontWeight: "700", color: "#74798d" }}>
                  {typeof member.displayName === "string" ? member.displayName : "Member"}
                </Text>
              </View>
            ))}
            <Pressable onPress={() => router.push("/(tabs)/team")} style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: "#eef1f8", alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: "#2747c8", fontWeight: "900" }}>More</Text>
            </Pressable>
          </ScrollView>
        ) : (
          <Pressable onPress={() => router.push("/(tabs)/team")} style={{ height: 58, borderRadius: 16, backgroundColor: "#eef1f8", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: "#2747c8", fontWeight: "800" }}>Invite your first team member</Text>
          </Pressable>
        )}
      </View>
      {error ? <Text style={{ color: "#ff9b91" }}>{error}</Text> : null}
      <Button label="Refresh account" kind="secondary" onPress={() => void refresh()} />
    </Screen>
  );
}
