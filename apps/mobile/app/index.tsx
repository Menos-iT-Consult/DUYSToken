import { useState } from "react";
import { router } from "expo-router";
import { ISO_COUNTRIES, onboardingSchema } from "@duys/shared";
import { Button, Field, Notice, Screen, SelectField, Text, colors } from "../components/ui";
import { api } from "../lib/api";

export default function OnboardingScreen() {
  const [displayName, setDisplayName] = useState("");
  const [countryCode, setCountryCode] = useState<string>(ISO_COUNTRIES[0].code);
  const [referralCode, setReferralCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError("");
    const parsed = onboardingSchema.safeParse({
      displayName,
      countryCode,
      referralCode: referralCode.trim() || undefined
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your details and try again.");
      return;
    }

    setBusy(true);
    try {
      await api.onboard(parsed.data);
      router.replace("/(tabs)/dashboard");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not complete onboarding.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text variant="eyebrow">WELCOME TO DUYS</Text>
      <Text variant="hero">Rewards that grow{`\n`}with your community.</Text>
      <Text variant="body">
        Set up your profile to join the $DUYS community and track your rewards.
      </Text>

      <Notice>
        Rewards are tracked by our servers. This app does not mine cryptocurrency on your device.
      </Notice>

      <Field
        label="Display name"
        value={displayName}
        onChangeText={setDisplayName}
        placeholder="How should we call you?"
        autoCapitalize="words"
        maxLength={80}
      />
      <SelectField
        label="Country"
        value={countryCode}
        options={ISO_COUNTRIES.map((country) => ({ label: country.name, value: country.code }))}
        onChange={setCountryCode}
      />
      <Field
        label="Referral code (optional)"
        value={referralCode}
        onChangeText={setReferralCode}
        placeholder="Enter a friend's code"
        autoCapitalize="characters"
      />

      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      <Button label={busy ? "Creating profile..." : "Create account"} onPress={submit} disabled={busy} />
      <Button
        label="Explore the app preview"
        kind="secondary"
        onPress={() => router.replace("/(tabs)/dashboard")}
      />
      <Text variant="caption">
        Preview does not create an account. Rewards and account data require a connection to the DUYS server.
      </Text>
    </Screen>
  );
}
