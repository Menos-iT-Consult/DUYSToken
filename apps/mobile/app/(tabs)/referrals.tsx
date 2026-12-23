import { useCallback, useEffect, useState } from "react";
import { api, ApiRecord } from "../../lib/api";
import { Button, Card, Notice, PageHeader, Screen, Text } from "../../components/ui";

function value(data: ApiRecord | null, key: string) {
  const item = data?.[key];
  return typeof item === "string" || typeof item === "number" ? String(item) : "—";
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
        <Text>Successful referrals · {value(data, "successfulReferrals")}</Text>
        <Text>Referral rewards · {value(data, "referralRewards")}</Text>
      </Card>
      {error ? <Text style={{ color: "#ff9b91" }}>{error}</Text> : null}
      <Button label={loading ? "Loading..." : "Refresh referrals"} kind="secondary" onPress={() => void refresh()} disabled={loading} />
    </Screen>
  );
}
