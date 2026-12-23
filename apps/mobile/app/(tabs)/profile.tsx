import { useCallback, useEffect, useState } from "react";
import { api, ApiRecord } from "../../lib/api";
import { Button, Card, Field, Notice, PageHeader, Screen, Text } from "../../components/ui";

function display(data: ApiRecord | null, key: string) {
  const value = data?.[key];
  return typeof value === "string" || typeof value === "number" ? String(value) : "—";
}

export default function ProfileScreen() {
  const [data, setData] = useState<ApiRecord | null>(null);
  const [providerRef, setProviderRef] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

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

  async function submitKyc() {
    setError("");
    setMessage("");
    if (!providerRef.trim()) {
      setError("Enter the reference returned by the approved identity verification provider.");
      return;
    }
    setSubmitting(true);
    try {
      await api.submitKyc({ providerRef });
      setMessage("Verification reference submitted. Your status changes only after the server/provider confirms it.");
      setProviderRef("");
      await refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not submit verification.");
    } finally {
      setSubmitting(false);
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
          Verification is handled by an approved provider. Never enter identity documents or sensitive personal data here.
        </Text>
        <Field
          label="Provider reference"
          value={providerRef}
          onChangeText={setProviderRef}
          placeholder="Reference from your provider"
          autoCapitalize="none"
        />
        <Button label={submitting ? "Submitting..." : "Submit verification reference"} onPress={() => void submitKyc()} disabled={submitting} />
      </Card>
      <Notice>
        KYC approval is determined by the provider and DUYS server. Submitting a reference does not mean your verification has been approved.
      </Notice>
      {message ? <Text style={{ color: "#b9f568" }}>{message}</Text> : null}
      {error ? <Text style={{ color: "#ff9b91" }}>{error}</Text> : null}
      <Button label={loading ? "Loading profile..." : "Refresh profile"} kind="secondary" onPress={() => void refresh()} disabled={loading} />
    </Screen>
  );
}
