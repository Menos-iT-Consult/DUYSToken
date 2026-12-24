import { useCallback, useEffect, useState } from "react";
import { Linking } from "react-native";
import { api, ApiRecord } from "../../lib/api";
import { Button, Card, Notice, PageHeader, Screen, Text } from "../../components/ui";

const webUrl = process.env.EXPO_PUBLIC_WEB_URL;

function display(data: ApiRecord | null, key: string) {
  const value = data?.[key];
  return typeof value === "string" || typeof value === "number" ? String(value) : "—";
}

export default function ProfileScreen() {
  const [data, setData] = useState<ApiRecord | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api.profile());
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load your profile.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  async function openKyc() {
    setError("");
    if (!webUrl) {
      setError("Secure KYC portal is not configured. Set EXPO_PUBLIC_WEB_URL.");
      return;
    }
    try {
      await Linking.openURL(new URL("/kyc", webUrl).toString());
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : "Could not open the secure KYC portal.");
    }
  }

  return (
    <Screen>
      <PageHeader title="Your profile" subtitle="Manage your account and identity verification." />
      <Card>
        <Text variant="eyebrow">ACCOUNT</Text>
        <Text>Display name · {display(data, "displayName")}</Text>
        <Text>Country · {display(data, "countryCode")}</Text>
        <Text>Email · {display(data, "email")}</Text>
      </Card>
      <Card>
        <Text variant="eyebrow">IDENTITY VERIFICATION</Text>
        <Text variant="title">Status: {display(data, "kycStatus")}</Text>
        <Text variant="body">
          Submit your ID and selfie through the private DUYS web portal. Automated screening is optional and a human reviewer makes every final decision.
        </Text>
        <Button label="Open secure KYC portal" onPress={() => void openKyc()} disabled={!webUrl} />
      </Card>
      <Notice>
        Evidence is stored privately and removed according to the platform's configured retention policy. You can decline biometric screening and request manual review.
      </Notice>
      {error ? <Text style={{ color: "#ff9b91" }}>{error}</Text> : null}
      <Button label={loading ? "Loading profile..." : "Refresh profile"} kind="secondary" onPress={() => void refresh()} disabled={loading} />
    </Screen>
  );
}
