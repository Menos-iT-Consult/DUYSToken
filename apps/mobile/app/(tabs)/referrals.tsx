import { useCallback, useEffect, useState } from "react";
import { api, ApiRecord } from "../../lib/api";
import { Button, Card, Notice, PageHeader, Screen, Text } from "../../components/ui";

function value(data: ApiRecord | null, key: string) {
  const item = data?.[key];
  return typeof item === "string" || typeof item === "number" ? String(item) : "—";
}

function referralList(data: ApiRecord | null) {
  const referrals = data?.referrals;
  return Array.isArray(referrals)
    ? referrals.filter((item): item is ApiRecord => typeof item === "object" && item !== null && !Array.isArray(item))
    : [];
}

export default function ReferralsScreen() {
  const [data, setData] = useState<ApiRecord | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api.referrals());
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load referrals.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const referrals = referralList(data);

  return (
    <Screen>
      <PageHeader title="Invite your people" subtitle="Grow the DUYS community together." />
      <Card>
        <Text variant="eyebrow">YOUR REFERRAL CODE</Text>
        <Text style={{ fontSize: 29, fontWeight: "900", letterSpacing: 2, color: "#b9f568" }}>
          {value(data, "referralCode")}
        </Text>
        <Text variant="body">
          Share your code with someone joining DUYS. Referral eligibility and any bonuses are confirmed by the server.
        </Text>
      </Card>
      <Notice>Referral rewards are subject to server validation. Self-referrals and duplicate accounts are not eligible.</Notice>
      <Card>
        <Text variant="eyebrow">YOUR COMMUNITY</Text>
        <Text>Joined through you · {referrals.length}</Text>
        <Text>Visibility · {value(data, "visibility")}</Text>
      </Card>
      {referrals.map((referral, index) => (
        <Card key={typeof referral.id === "string" ? referral.id : `referral-${index}`}>
          <Text>{typeof referral.displayName === "string" ? referral.displayName : "Community member"}</Text>
          <Text variant="caption">
            {typeof referral.joinedAt === "string" ? `Joined ${new Date(referral.joinedAt).toLocaleDateString()}` : "Joined date unavailable"}
            {typeof referral.totalMined === "string" ? ` · ${referral.totalMined} DUYS mined` : ""}
          </Text>
        </Card>
      ))}
      {error ? <Text style={{ color: "#ff9b91" }}>{error}</Text> : null}
      <Button label={loading ? "Loading..." : "Refresh referrals"} kind="secondary" onPress={() => void refresh()} disabled={loading} />
    </Screen>
  );
}
