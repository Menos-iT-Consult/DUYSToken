import { Redirect, useLocalSearchParams } from "expo-router";

export default function MobileReferralRoute() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const referralCode = Array.isArray(code) ? code[0] : code;
  return <Redirect href={referralCode ? `/?ref=${encodeURIComponent(referralCode.toUpperCase())}` : "/"} />;
}
