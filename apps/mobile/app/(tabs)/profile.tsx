import { useCallback, useEffect, useState } from "react";
import { Image, Linking } from "react-native";
import { router } from "expo-router";
import { api, ApiRecord } from "../../lib/api";
import { Button, Card, Field, Notice, PageHeader, Screen, Text, VerifiedBadge } from "../../components/ui";

const webUrl = process.env.EXPO_PUBLIC_WEB_URL;

function isRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function display(data: ApiRecord | null, key: string) {
  const value = data?.[key];
  return typeof value === "string" || typeof value === "number" ? String(value) : "—";
}

export default function ProfileScreen() {
  const [data, setData] = useState<ApiRecord | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [walletAddress, setWalletAddress] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.profile();
      if (!isRecord(response.user)) {
        throw new Error("The server returned an invalid profile.");
      }
      setData(response.user);
      if (typeof response.user.walletAddress === "string") setWalletAddress(response.user.walletAddress);
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load your profile.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  async function openPortal(path: string) {
    setError("");
    if (!webUrl) {
      setError("Secure account portal is not configured. Set EXPO_PUBLIC_WEB_URL.");
      return;
    }
    try {
      await Linking.openURL(new URL(path, webUrl).toString());
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : "Could not open the secure account portal.");
    }
  }

  async function signOut() {
    try {
      await api.signOut();
      router.replace("/");
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "Could not sign out.");
    }

    async function submitWallet() {
      setLoading(true);
      setError("");
      setNotice("");
      try {
        const result = await api.submitWallet(walletAddress.trim());
        await refresh();
        setError("");
        const network = typeof result.network === "string" ? result.network : "BEP-20 / ERC-20";
        setNotice(`Wallet submitted for admin review. Detected network: ${network}`);
      } catch (walletError) {
        setError(walletError instanceof Error ? walletError.message : "Could not submit wallet.");
      } finally {
        setLoading(false);
      }
    }
  }

  return (
    <Screen>
      <PageHeader title="Your profile" subtitle="Manage your account and identity verification." />
      <Card>
        <Text variant="eyebrow">ACCOUNT</Text>
        <Image
          source={typeof data?.profilePhotoKey === "string"
            ? { uri: `${(process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "")}/api/profile/photo/${String(data.id)}` }
            : { uri: `${(process.env.EXPO_PUBLIC_WEB_URL ?? "").replace(/\/+$/, "")}/avatar-placeholder.svg` }}
          style={{ width: 96, height: 96, borderRadius: 48, alignSelf: "center", marginBottom: 8, backgroundColor: "#eef1f8" }}
        />
        <Text>Display name · {display(data, "displayName")}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text>Username · {display(data, "username")}</Text>
          {data?.kycStatus === "APPROVED" && <VerifiedBadge size={16} />}
        </View>
        <Text>Country · {display(data, "countryCode")}</Text>
        <Text>Email · {display(data, "email")}</Text>
      </Card>
      <Card>
        <Text variant="eyebrow">IDENTITY VERIFICATION</Text>
        <Text variant="title">Status: {display(data, "kycStatus")}</Text>
        <Text variant="body">
          Submit your ID and selfie through the private DUYS web portal. Automated screening is optional and a human reviewer makes every final decision.
        </Text>
        <Button label="Open secure KYC portal" onPress={() => void openPortal("/kyc")} disabled={!webUrl} />
      </Card>
      <Card>
        <Text variant="eyebrow">WALLET</Text>
        <Field
          label="Ethereum-compatible wallet address"
          value={walletAddress}
          onChangeText={setWalletAddress}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={42}
          placeholder="0x..."
        />
        <Text variant="caption">BEP-20 and ERC-20 share the same 0x address format. Submitted wallets remain pending admin review.</Text>
        <Button label={loading ? "Submitting..." : "Submit wallet"} onPress={() => void submitWallet()} disabled={loading} />
        {notice ? <Text style={{ color: "#2747c8", fontWeight: "700" }}>{notice}</Text> : null}
      </Card>
      <Card>
        <Text variant="eyebrow">CLAIMS</Text>
        <Text variant="body">Review account claim eligibility and connect your verified wallet in the secure web portal.</Text>
        <Text>Wallet · {display(data, "walletAddress")}</Text>
        <Button label="Open claims" kind="secondary" onPress={() => void openPortal("/claim")} disabled={!webUrl} />
      </Card>
      <Notice>
        Evidence is stored privately and removed according to the platform's configured retention policy. You can decline biometric screening and request manual review.
      </Notice>
      {error ? <Text style={{ color: "#ff9b91" }}>{error}</Text> : null}
      <Button label={loading ? "Loading profile..." : "Refresh profile"} kind="secondary" onPress={() => void refresh()} disabled={loading} />
      <Button label="Sign out" kind="secondary" onPress={() => void signOut()} />
    </Screen>
  );
}
