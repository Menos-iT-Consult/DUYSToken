import { useCallback, useEffect, useState } from "react";
import { Share, View } from "react-native";
import { api, ApiRecord } from "../../lib/api";
import { Button, Card, Screen, Text, VerifiedBadge } from "../../components/ui";

function referrals(value: unknown): ApiRecord[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is ApiRecord => typeof entry === "object" && entry !== null)
    : [];
}

export default function TeamScreen() {
  const [data, setData] = useState<ApiRecord | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api.referrals());
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load team.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const code = typeof data?.referralCode === "string" ? data.referralCode : "";
  const team = referrals(data?.referrals);
  const base = (process.env.EXPO_PUBLIC_WEB_URL ?? "").replace(/\/+$/, "");

  async function share() {
    if (!code || !base) {
      setError("Referral sharing is not configured.");
      return;
    }
    await Share.share({ title: "Join DUYS", message: `${base}/r/${encodeURIComponent(code)}` });
  }

  return (
    <Screen>
      <Text variant="eyebrow">COMMUNITY</Text>
      <Text variant="title">Team</Text>
      <Card style={{ backgroundColor: "#2747c8", borderColor: "#4161d4" }}>
        <Text variant="eyebrow" style={{ color: "#d8e0ff" }}>YOUR REFERRAL CODE</Text>
        <Text style={{ color: "#fff", fontSize: 28, fontWeight: "900", letterSpacing: 1 }}>{code || "-"}</Text>
        <Text variant="body" style={{ color: "#d8e0ff" }}>Share your link and invite verified members to join DUYS.</Text>
        <Button label="Share invite" onPress={() => void share()} disabled={!code || !base} />
      </Card>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <Card style={{ flex: 1 }}>
          <Text variant="caption">Referrals</Text>
          <Text style={{ fontSize: 30, fontWeight: "900", color: "#b9f568" }}>{team.length}</Text>
        </Card>
        <Card style={{ flex: 1 }}>
          <Text variant="caption">Visibility</Text>
          <Text style={{ fontSize: 18, fontWeight: "900" }}>{typeof data?.visibility === "string" ? data.visibility : "-"}</Text>
        </Card>
      </View>
      <Text variant="title">Your team</Text>
      {team.map((member, index) => (
        <Card key={typeof member.id === "string" ? member.id : `member-${index}`}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={{ fontWeight: "800" }}>{typeof member.displayName === "string" ? member.displayName : "Community member"}</Text>
            {member.kycStatus === "APPROVED" && <VerifiedBadge size={14} />}
          </View>
          <Text variant="caption">{typeof member.joinedAt === "string" ? new Date(member.joinedAt).toLocaleDateString() : "Joined"}</Text>
        </Card>
      ))}
      {!loading && team.length === 0 && <Card><Text variant="title">No referrals yet</Text><Text variant="body">Your invited users will appear here.</Text></Card>}
      {error ? <Text style={{ color: "#ff9b91" }}>{error}</Text> : null}
      <Button label={loading ? "Loading team..." : "Refresh team"} kind="secondary" onPress={() => void refresh()} disabled={loading} />
    </Screen>
  );
}
