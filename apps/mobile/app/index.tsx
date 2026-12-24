import { useEffect, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { ISO_COUNTRIES, onboardingSchema } from "@duys/shared";
import {
  Button,
  Field,
  Notice,
  PasswordField,
  Screen,
  SelectField,
  Text,
  colors
} from "../components/ui";
import { api, ApiRecord } from "../lib/api";

WebBrowser.maybeCompleteAuthSession();

type AuthMode = "login" | "signup";

function isRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function accountUser(value: unknown): ApiRecord | null {
  return isRecord(value) && isRecord(value.user) ? value.user : null;
}

export default function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [countryCode, setCountryCode] = useState<string>("US");
  const [referralCode, setReferralCode] = useState("");
  const [username, setUsername] = useState("");
  const searchParams = useLocalSearchParams<{ ref?: string | string[] }>();
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const googleEnabled = Boolean(
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID &&
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID &&
    process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID
  );
  const [googleRequest, googleResponse, promptGoogle] = Google.useIdTokenAuthRequest({
    clientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID
  });

  useEffect(() => {
    const referralParam = Array.isArray(searchParams.ref) ? searchParams.ref[0] : searchParams.ref;
    if (referralParam) {
      setReferralCode(referralParam.trim().toUpperCase());
    }
  }, [searchParams.ref]);

  useEffect(() => {
    let active = true;
    void api.currentUser()
      .then((result) => {
        if (!active) return;
        const user = accountUser(result);
        if (typeof user?.countryCode === "string") {
          router.replace("/(tabs)/dashboard");
        } else if (user) {
          setDisplayName(typeof user.displayName === "string" ? user.displayName : "");
          setEmail(typeof user.email === "string" ? user.email : "");
          setUsername(typeof user.username === "string" ? user.username : "");
          setNeedsOnboarding(true);
        }
      })
      .catch(() => {
        if (active) setError("");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (googleResponse?.type !== "success") return;
    const idToken = googleResponse.params.id_token;
    if (!idToken) {
      setError("Google did not return an ID token. Try again.");
      return;
    }

    let active = true;
    setBusy(true);
    setError("");
    void api.googleSignIn(idToken)
      .then((result) => {
        if (!active) return;
        const user = accountUser(result);
        if (typeof user?.countryCode === "string") {
          router.replace("/(tabs)/dashboard");
          return;
        }
        setDisplayName(typeof user?.displayName === "string" ? user.displayName : "");
        setEmail(typeof user?.email === "string" ? user.email : "");
        setUsername(typeof user?.username === "string" ? user.username : "");
        setNeedsOnboarding(true);
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Google sign-in failed.");
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => { active = false; };
  }, [googleResponse]);

  async function finishOnboarding() {
    const normalizedUsername = username.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9_-]{2,39}$/.test(normalizedUsername)) {
      setError("Username must be 3-40 characters and use only letters, numbers, underscores or hyphens.");
      return;
    }
    const parsed = onboardingSchema.safeParse({
      displayName,
      username: normalizedUsername,
      countryCode,
      referralCode: referralCode.trim() || undefined
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your profile details and try again.");
      return;
    }
    await api.onboard(parsed.data);
    router.replace("/(tabs)/dashboard");
  }

  async function submit() {
    setError("");
    if (mode === "signup" && !/^[A-Z0-9][A-Z0-9_-]{2,39}$/.test(username.trim().toUpperCase())) {
      setError("Username must be 3-40 characters and use only letters, numbers, underscores or hyphens.");
      return;
    }
    if (!needsOnboarding && mode === "signup" && password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      if (needsOnboarding) {
        await finishOnboarding();
        return;
      }

      const result = mode === "signup"
        ? await api.signup(email, password, username)
        : await api.login(email, password);
      const user = accountUser(result);

      if (mode === "signup" || !user?.countryCode) {
        setNeedsOnboarding(true);
        setDisplayName(typeof user?.displayName === "string" ? user.displayName : displayName);
        setEmail(typeof user?.email === "string" ? user.email : email);
        setUsername(typeof user?.username === "string" ? user.username : username);
        if (mode === "signup") await finishOnboarding();
        return;
      }
      router.replace("/(tabs)/dashboard");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not continue. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setNeedsOnboarding(false);
    setError("");
  }

  return (
    <Screen>
      <Text variant="eyebrow">YOUR DUYS ACCOUNT</Text>
      <Text variant="hero">{needsOnboarding ? "Complete your profile." : mode === "login" ? "Welcome back." : "Join the community."}</Text>
      <Text variant="body">
        Sign in or create an account to access your DUYS dashboard and account services.
      </Text>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button
          label="Sign in"
          kind={mode === "login" && !needsOnboarding ? "primary" : "secondary"}
          onPress={() => changeMode("login")}
          disabled={busy || needsOnboarding}
        />
        <Button
          label="Create account"
          kind={mode === "signup" && !needsOnboarding ? "primary" : "secondary"}
          onPress={() => changeMode("signup")}
          disabled={busy || needsOnboarding}
        />
      </View>

      {needsOnboarding ? (
        <>
          <Notice>Your account is signed in. Complete your profile to continue.</Notice>
          <Field label="Display name" value={displayName} onChangeText={setDisplayName} autoCapitalize="words" maxLength={80} />
          <Field label="Username" value={username} onChangeText={(value) => setUsername(value.replace(/\s/g, ""))} autoCapitalize="none" maxLength={40} />
          <SelectField
            label="Country"
            value={countryCode}
            options={ISO_COUNTRIES.map((country) => ({ label: country.name, value: country.code }))}
            onChange={setCountryCode}
          />
          <Field label="Referral code (optional)" value={referralCode} onChangeText={setReferralCode} autoCapitalize="characters" maxLength={80} />
        </>
      ) : (
        <>
          {mode === "signup" && (
            <>
              <Field label="Display name" value={displayName} onChangeText={setDisplayName} autoCapitalize="words" maxLength={80} />
              <Field label="Username" value={username} onChangeText={(value) => setUsername(value.replace(/\s/g, ""))} autoCapitalize="none" maxLength={40} />
              <SelectField
                label="Country"
                value={countryCode}
                options={ISO_COUNTRIES.map((country) => ({ label: country.name, value: country.code }))}
                onChange={setCountryCode}
              />
              <Field label="Referral code (optional)" value={referralCode} onChangeText={setReferralCode} autoCapitalize="characters" maxLength={80} />
            </>
          )}
          <Field label="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" maxLength={254} />
          <PasswordField
            label="Password (at least 8 characters)"
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            maxLength={256}
          />
        </>
      )}

      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      <Button
        label={busy ? "Please wait..." : needsOnboarding ? "Finish profile" : mode === "login" ? "Sign in" : "Create account"}
        onPress={() => void submit()}
        disabled={busy}
      />
      {!needsOnboarding && googleEnabled && (
        <Button
          label={busy ? "Please wait..." : "Continue with Google"}
          kind="secondary"
          onPress={() => { void promptGoogle(); }}
          disabled={busy || !googleRequest}
        />
      )}
      {!needsOnboarding && !googleEnabled && (
        <Text variant="caption">Google sign-in will be available when the app’s OAuth client IDs are configured.</Text>
      )}
      <Notice>
        Rewards are tracked by DUYS servers. The app does not mine cryptocurrency on your device.
      </Notice>
    </Screen>
  );
}
