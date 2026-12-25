import { useCallback, useEffect, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { router } from "expo-router";
import { api, ApiRecord } from "../lib/api";
import { Card, Screen, Text, colors } from "../components/ui";

function records(value: unknown): ApiRecord[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is ApiRecord => typeof entry === "object" && entry !== null)
    : [];
}

export default function StatsScreen() {
  const [leaderboard, setLeaderboard] = useState<ApiRecord | null>(null);
  const [session, setSession] = useState<ApiRecord | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [rankings, mining] = await Promise.all([api.leaderboards(), api.dashboard()]);
      setLeaderboard(rankings);
      setSession(mining);
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load stats.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const users = records(leaderboard?.individuals);
  const growth = records(leaderboard?.userGrowth);
  const maxGrowth = Math.max(1, ...growth.map((entry) => typeof entry.users === "number" ? entry.users : 0));
  const [viewMode, setViewMode] = useState<"users" | "coins">("users");

  return (
    <Screen>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 8 }}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontSize: 18, fontWeight: "800" }}>{"<"}</Text>
        </Pressable>
        <Text variant="title">Stats</Text>
      </View>

      <View style={{ flexDirection: "row", backgroundColor: "#182a82", borderRadius: 18, padding: 18, gap: 12 }}>
        <View style={{ flex: 1, borderRightWidth: 1, borderRightColor: "#ffffff22" }}>
          <Text variant="eyebrow" style={{ color: "#b9c6ff" }}>ACTIVE USERS</Text>
          <Text style={{ color: "#fff", fontSize: 28, fontWeight: "900" }}>{String(leaderboard?.activeUsers ?? session?.activeMiners ?? 0)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="eyebrow" style={{ color: "#b9c6ff" }}>TOTAL COINS</Text>
          <Text style={{ color: "#fff", fontSize: 22, fontWeight: "900" }}>{typeof leaderboard?.globalMined === "string" ? leaderboard.globalMined : "0"} DUYS</Text>
        </View>
      </View>

      <View style={{ backgroundColor: "#fff", borderRadius: 24, padding: 18, borderWidth: 1, borderColor: colors.border, marginTop: 4 }}>
        <View style={{ height: 48, borderRadius: 24, backgroundColor: "#eef1f8", flexDirection: "row", padding: 4, marginBottom: 18 }}>
          <Pressable onPress={() => setViewMode("users")} style={{ flex: 1, borderRadius: 20, backgroundColor: viewMode === "users" ? "#15182b" : "transparent", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: viewMode === "users" ? "#fff" : "#74798d", fontWeight: "800" }}>Total users</Text>
          </Pressable>
          <Pressable onPress={() => setViewMode("coins")} style={{ flex: 1, borderRadius: 20, backgroundColor: viewMode === "coins" ? "#15182b" : "transparent", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: viewMode === "coins" ? "#fff" : "#74798d", fontWeight: "800" }}>Total coins</Text>
          </Pressable>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 14 }}>
          <Text variant="title" style={{ fontSize: 18 }}>{viewMode === "users" ? "USER GROWTH" : "COIN GROWTH"}</Text>
          <Text variant="caption">7 days</Text>
        </View>
        <View style={{ height: 190, flexDirection: "row", alignItems: "flex-end", gap: 7 }}>
          {growth.map((entry, index) => {
            const count = typeof entry.users === "number" ? entry.users : 0;
            const height = count === 0 ? 8 : Math.max(18, (count / maxGrowth) * 140);
            return (
              <View key={typeof entry.date === "string" ? entry.date : `day-${index}`} style={{ flex: 1, alignItems: "center", gap: 5 }}>
                <View style={{ width: "78%", height, borderRadius: 8, backgroundColor: "#4d5a70" }} />
                <Text variant="caption" style={{ fontSize: 9 }}>{typeof entry.date === "string" ? entry.date.slice(5) : ""}</Text>
              </View>
            );
          })}
        </View>
      </View>

      <View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <Text variant="title">Top users</Text>
          <Pressable onPress={() => void refresh()}><Text style={{ color: "#2747c8", fontWeight: "800" }}>{loading ? "Refreshing" : "see all"}</Text></Pressable>
        </View>
        {users.map((entry, index) => (
          <View key={typeof entry.id === "string" ? entry.id : `top-${index}`} style={{ flexDirection: "row", alignItems: "center", marginBottom: 10, minHeight: 58 }}>
            {typeof entry.profilePhotoUrl === "string" ? (
              <Image source={{ uri: `${(process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "")}${entry.profilePhotoUrl}` }} style={{ width: 52, height: 52, borderRadius: 26, marginRight: 12, backgroundColor: "#eef1f8" }} />
            ) : (
              <Image source={{ uri: `${(process.env.EXPO_PUBLIC_WEB_URL ?? "").replace(/\/+$/, "")}/avatar-placeholder.svg` }} style={{ width: 52, height: 52, borderRadius: 26, marginRight: 12, backgroundColor: "#eef1f8" }} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "800" }}>{typeof entry.displayName === "string" ? entry.displayName : "User"}</Text>
              <Text variant="caption">{typeof entry.countryCode === "string" ? entry.countryCode : "Global"}</Text>
            </View>
            <Text style={{ color: "#74798d", fontWeight: "800" }}>{typeof entry.totalMined === "string" ? entry.totalMined : "0"} DUYS</Text>
          </View>
        ))}
      </View>
      {error ? <Text style={{ color: "#ff9b91" }}>{error}</Text> : null}
    </Screen>
  );
}
