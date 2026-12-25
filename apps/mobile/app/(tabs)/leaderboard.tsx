import { useCallback, useEffect, useState } from "react";
import { Image, View } from "react-native";
import { api, ApiRecord } from "../../lib/api";
import { Button, Card, PageHeader, Screen, Text, VerifiedBadge } from "../../components/ui";

function records(value: unknown): ApiRecord[] {
  return Array.isArray(value)
    ? value.filter((item): item is ApiRecord => typeof item === "object" && item !== null && !Array.isArray(item))
    : [];
}

function field(entry: ApiRecord | null, keys: string[]) {
  if (!entry) return "—";
  for (const key of keys) {
    const value = entry[key];
    if (typeof value === "string" || typeof value === "number") return String(value);
  }
  return "—";
}

export default function LeaderboardScreen() {
  const [data, setData] = useState<ApiRecord | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api.leaderboards());
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load leaderboards.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const entries = records(data?.individuals ?? data?.entries ?? data?.leaderboard ?? data?.users);
  const countries = records(data?.countries);
  const metric = data?.countryRankingMetric;
  return (
    <Screen>
      <PageHeader title="Leaderboard" subtitle="See how the community is progressing." />
      <Card>
        <Text variant="eyebrow">COMMUNITY RANKING</Text>
        <Text variant="caption">Rankings and reward totals are provided by the server and may refresh periodically.</Text>
      </Card>
      <Card style={{ backgroundColor: "#182a82", borderColor: "#2d48a5", flexDirection: "row", justifyContent: "space-between" }}>
        <View>
          <Text variant="eyebrow" style={{ color: "#b9c6ff" }}>GLOBAL MINED</Text>
          <Text style={{ color: "#fff", fontSize: 24, fontWeight: "900" }}>{field(data, ["globalMined"])} DUYS</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text variant="eyebrow" style={{ color: "#b9c6ff" }}>ACTIVE</Text>
          <Text style={{ color: "#b9f568", fontSize: 24, fontWeight: "900" }}>{field(data, ["activeUsers"])}</Text>
        </View>
      </Card>
      {entries.length ? entries.map((entry, index) => (
        <Card key={`${field(entry, ["id", "userId", "displayName"])}-${index}`} style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ width: 38, fontSize: 20, fontWeight: "800", color: "#b9f568" }}>#{field(entry, ["rank"]) === "—" ? index + 1 : field(entry, ["rank"])}</Text>
          {typeof entry.profilePhotoUrl === "string" ? (
            <Image
              source={{ uri: `${(process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "")}${entry.profilePhotoUrl}` }}
              style={{ width: 42, height: 42, borderRadius: 21, marginRight: 10, backgroundColor: "#173126" }}
            />
          ) : (
            <Image
              source={{ uri: `${(process.env.EXPO_PUBLIC_WEB_URL ?? "").replace(/\/+$/, "")}/avatar-placeholder.svg` }}
              style={{ width: 42, height: 42, borderRadius: 21, marginRight: 10, backgroundColor: "#eef1f8" }}
            />
          )}
          <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={{ fontWeight: "700" }}>{field(entry, ["displayName", "handle", "name"])}</Text>
            {entry.kycStatus === "APPROVED" && <VerifiedBadge size={14} />}
          </View>
          {typeof entry.countryCode === "string" && (
            <Image
              source={{ uri: `https://flagcdn.com/${entry.countryCode.toLowerCase()}.svg` }}
              style={{ width: 24, height: 16, borderRadius: 3, marginRight: 8 }}
            />
          )}
          <Text style={{ color: "#a3b8aa" }}>{field(entry, ["totalMined", "totalRewards", "balance", "score"])}</Text>
        </Card>
      )) : (
        <Card>
          <Text variant="title">Rankings will appear here</Text>
          <Text variant="body">
            {data
              ? "No leaderboard entries are available in the server response yet."
              : "Connect to the DUYS server to load the latest verified rankings."}
          </Text>
        </Card>
      )}
      {countries.length ? (
        <Card>
          <Text variant="eyebrow">COUNTRY RANKING</Text>
          {countries.map((entry, index) => (
            <View key={field(entry, ["countryCode"])} style={{ marginTop: 9, flexDirection: "row", alignItems: "center", gap: 8 }}>
              {typeof entry.countryCode === "string" && (
                <Image
                  source={{ uri: `https://flagcdn.com/${entry.countryCode.toLowerCase()}.svg` }}
                  style={{ width: 24, height: 16, borderRadius: 3 }}
                />
              )}
              <Text>
                #{field(entry, ["rank"]) === "—" ? index + 1 : field(entry, ["rank"])} · {field(entry, ["countryCode"])} · {field(entry, metric === "AVERAGE_PER_USER" ? ["averageMinedPerUser"] : ["totalMined"])} DUYS
              </Text>
            </View>
          ))}
        </Card>
      ) : null}
      {error ? <Text style={{ color: "#ff9b91" }}>{error}</Text> : null}
      <Button label={loading ? "Refreshing..." : "Refresh rankings"} kind="secondary" onPress={() => void refresh()} disabled={loading} />
    </Screen>
  );
}
