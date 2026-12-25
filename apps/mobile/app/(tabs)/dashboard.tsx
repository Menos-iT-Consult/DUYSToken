import { useCallback, useEffect, useRef, useState } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { formatMiningRate, getTimeBasedGreeting } from "@duys/shared";
import { api, ApiRecord } from "../../lib/api";
import { AppIcon, Button, Screen, Text, VerifiedBadge } from "../../components/ui";

function display(value: unknown, fallback: string) {
  if (typeof value === "number") return value.toLocaleString();
  if (typeof value === "string" && value.trim()) return value;
  return fallback;
}

function isRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function initials(value: string) {
  return value.split(/\s+/).map((part) => part[0] ?? "").slice(0, 2).join("").toUpperCase() || "DU";
}

export default function DashboardScreen() {
  const [data, setData] = useState<ApiRecord | null>(null);
  const [profile, setProfile] = useState<ApiRecord | null>(null);
  const [rankings, setRankings] = useState<ApiRecord | null>(null);
  const [team, setTeam] = useState<ApiRecord[]>([]);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const [balancePageWidth, setBalancePageWidth] = useState(0);
  const [balanceSlide, setBalanceSlide] = useState(0);
  const balanceCarouselRef = useRef<ScrollView>(null);

  const refresh = useCallback(async () => {
    try {
      setError("");
      const [session, account, leaderboard] = await Promise.all([
        api.dashboard(),
        api.profile(),
        api.leaderboards()
      ]);
      const referralData = await api.referrals();
      setTeam(Array.isArray(referralData.referrals)
        ? referralData.referrals.filter((entry): entry is ApiRecord =>
            typeof entry === "object" && entry !== null
          )
        : []);
      setData(session);
      setProfile(isRecord(account.user) ? account.user : null);
      setRankings(leaderboard);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load your dashboard.");
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const active = data?.active === true || data?.status === "ACTIVE";
  const claimReady = data?.availableToClaim === true || data?.status === "READY_TO_CLAIM";
  const endsAt = typeof data?.endsAt === "string" ? new Date(data.endsAt).getTime() : 0;
  const remaining = active && endsAt > now ? Math.max(0, endsAt - now) : 0;
  const hours = Math.floor(remaining / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  const timeLeft = active
    ? `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
    : claimReady ? "Ready to claim" : "No active session";
  const rateValue = typeof data?.ratePerHour === "string" || typeof data?.ratePerHour === "number"
    ? data.ratePerHour
    : "0";
  const individualRows = Array.isArray(rankings?.individuals)
    ? rankings.individuals.filter((entry): entry is ApiRecord =>
        typeof entry === "object" && entry !== null
      )
    : [];
  const globalRank = typeof profile?.id === "string"
    ? individualRows.find((entry) => entry.id === profile.id)?.rank
    : undefined;
  const username = typeof profile?.username === "string" && profile.username.trim()
    ? `@${profile.username.replace(/^@/, "")}`
    : display(profile?.displayName, "DUYS member");
  const apiBase = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
  const profilePhotoUrl = typeof profile?.profilePhotoKey === "string" && typeof profile.id === "string"
    ? `${apiBase}/api/profile/photo/${profile.id}`
    : null;
  const liveBalance =
    active && typeof data?.balance === "string" && typeof data?.sessionStartedAt === "string"
      ? Number(data.balance) +
        Number(display(data.ratePerHour, "0")) *
        Math.max(0, now - new Date(data.sessionStartedAt).getTime()) / (60 * 60 * 1000)
      : typeof data?.balance === "string" ? Number(data.balance) : 0;
  const balanceText = liveBalance.toLocaleString("en-US", { maximumFractionDigits: 8 });
  return (
    <Screen>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 68 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 11, flex: 1 }}>
          {profilePhotoUrl ? (
            <Image source={{ uri: profilePhotoUrl }} style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: "#eef1f8" }} />
          ) : (
            <View style={{ width: 54, height: 54, borderRadius: 27, alignItems: "center", justifyContent: "center", backgroundColor: "#dce5f2" }}>
              <Text style={{ color: "#2747c8", fontSize: 16, fontWeight: "900" }}>{initials(username.replace(/^@/, ""))}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text variant="body" style={{ color: "#181a23", marginTop: 0, lineHeight: 20 }}>{getTimeBasedGreeting(new Date(now))},</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Text numberOfLines={1} variant="title" style={{ fontSize: 17 }}>{username}</Text>
              {profile?.kycStatus === "APPROVED" && <VerifiedBadge size={17} />}
            </View>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open stats"
          onPress={() => router.push("/stats")}
          style={{ width: 42, height: 42, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}
        >
          <View style={{ gap: 5 }}>{[0, 1].map((dot) => <View key={dot} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: "#15182b" }} />)}</View>
          <View style={{ gap: 5 }}>{[2, 3].map((dot) => <View key={dot} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: "#15182b" }} />)}</View>
        </Pressable>
      </View>

      <View style={{ alignSelf: "stretch", marginHorizontal: -22, paddingHorizontal: 22, paddingTop: 27, paddingBottom: 30, borderTopLeftRadius: 32, borderTopRightRadius: 32, borderBottomLeftRadius: 42, borderBottomRightRadius: 42, backgroundColor: "#09052f", alignItems: "center", gap: 15, overflow: "hidden" }}>
        <ScrollView
          ref={balanceCarouselRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={{ width: "100%" }}
          contentContainerStyle={{ width: "200%" }}
          onLayout={(event) => setBalancePageWidth(event.nativeEvent.layout.width)}
          onMomentumScrollEnd={(event) => {
            const pageWidth = event.nativeEvent.layoutMeasurement.width;
            if (pageWidth > 0) setBalanceSlide(Math.round(event.nativeEvent.contentOffset.x / pageWidth));
          }}
        >
          <View style={{ width: "50%", alignItems: "center", gap: 15 }}>
            <Text variant="eyebrow" style={{ color: "#e5e3f5", fontSize: 13, letterSpacing: 0.3 }}>CURRENT BALANCE</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Balance information"
              onPress={() => router.push("/stats")}
              style={{ position: "absolute", right: 7, top: 47, width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: "#31c98a", alignItems: "center", justifyContent: "center" }}
            >
              <AppIcon name="info" color="#31c98a" size={15} />
            </Pressable>
            <View style={{ width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 }}>
              <View style={{ width: 34, height: 34, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "#20c98a" }}>
                <Text style={{ color: "#fff", fontSize: 26, lineHeight: 29, fontWeight: "900" }}>↑</Text>
              </View>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1, color: "#fff", fontSize: 36, lineHeight: 43, fontWeight: "900", letterSpacing: -1.3 }}>
                {balanceText}
              </Text>
              <Text style={{ color: "#fff", fontFamily: "serif", fontSize: 18 }}>DUYS</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 25, backgroundColor: "#292552", maxWidth: "100%" }}>
              <View style={{ flexShrink: 1 }}>
                <Text numberOfLines={1} variant="caption" style={{ color: "#fff", fontSize: 8 }}>EARNING RATE</Text>
                <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1, color: "#31db9b", fontSize: 15, fontWeight: "900" }}>+{formatMiningRate(rateValue)}</Text>
                  <Text style={{ color: "#fff", fontSize: 10 }}>DUYS/h</Text>
                </View>
              </View>
              <View style={{ width: 1, height: 25, backgroundColor: "#ffffff40" }} />
              <View style={{ flexShrink: 1, alignItems: "center" }}>
                <Text numberOfLines={1} variant="caption" style={{ color: "#d4d1ed", fontSize: 8 }}>TIME LEFT</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={`Time left: ${timeLeft}`} style={{ color: "#fff", fontSize: 11, fontWeight: "800" }}>
                  {active ? timeLeft : claimReady ? "Ready" : "Inactive"}
                </Text>
              </View>
            </View>
          </View>
          <View style={{ width: "50%", alignItems: "center", justifyContent: "center", gap: 15 }}>
            <Text variant="eyebrow" style={{ color: "#e5e3f5", fontSize: 13 }}>VERIFIED BALANCE</Text>
            <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: 8 }}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1, color: "#fff", fontSize: 34, fontWeight: "900" }}>
                {display(data?.verifiedBalance, "0")}
              </Text>
              <Text style={{ color: "#fff", fontFamily: "serif", fontSize: 17 }}>DUYS</Text>
            </View>
            <View style={{ width: "100%", flexDirection: "row", justifyContent: "center", gap: 18, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 25, backgroundColor: "#292552" }}>
              <View style={{ alignItems: "center", flex: 1 }}>
                <Text variant="caption" style={{ color: "#d4d1ed", fontSize: 8 }}>TOTAL REWARDS</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: "#31db9b", fontSize: 13, fontWeight: "900" }}>{display(data?.totalRewards, "0")} DUYS</Text>
              </View>
              <View style={{ width: 1, backgroundColor: "#ffffff40" }} />
              <View style={{ alignItems: "center", flex: 1 }}>
                <Text variant="caption" style={{ color: "#d4d1ed", fontSize: 8 }}>SESSIONS</Text>
                <Text style={{ color: "#fff", fontSize: 13, fontWeight: "900" }}>{display(data?.sessionClaims, "0")}</Text>
              </View>
            </View>
          </View>
        </ScrollView>
        <View style={{ flexDirection: "row", gap: 6, marginTop: 3 }}>
          {[0, 1].map((slide) => (
            <Pressable
              key={slide}
              accessibilityRole="button"
              accessibilityLabel={`Show balance summary ${slide + 1}`}
              accessibilityState={{ selected: balanceSlide === slide }}
              disabled={!balancePageWidth}
              onPress={() => balanceCarouselRef.current?.scrollTo({ x: slide * balancePageWidth, animated: true })}
              style={{ width: 12, height: 12, alignItems: "center", justifyContent: "center" }}
            >
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: balanceSlide === slide ? "#fff" : "#ffffff60" }} />
            </Pressable>
          ))}
        </View>
      </View>

      <View style={{ gap: 9 }}>
        <Text variant="title" style={{ fontSize: 21, textTransform: "uppercase" }}>Overview</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 14, paddingRight: 22 }}
        >
          <View style={{ width: 278, minHeight: 156, padding: 18, borderRadius: 24, backgroundColor: "#171079", overflow: "hidden" }}>
            <View style={{ position: "absolute", right: 14, top: 13, width: 150, height: 150, borderRadius: 80, borderWidth: 1, borderColor: "#ffffff12" }} />
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text variant="eyebrow" style={{ color: "#fff", fontSize: 13, letterSpacing: 0 }}>AMBASSADOR</Text>
              <Text variant="caption" style={{ color: "#fff", fontWeight: "800" }}>{profile?.kycStatus === "APPROVED" ? "VERIFIED" : "MEMBER"}</Text>
            </View>
            <View style={{ flexDirection: "row", gap: 20, marginTop: 22 }}>
              <View style={{ flex: 1 }}>
                <Text variant="caption" style={{ color: "#a9a7d5", fontSize: 10 }}>REFERRALS</Text>
                <Text style={{ color: "#fff", fontSize: 29, fontWeight: "900" }}>{team.length.toLocaleString()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="caption" style={{ color: "#a9a7d5", fontSize: 10 }}>GLOBAL RANK</Text>
                <Text style={{ color: "#fff", fontSize: 29, fontWeight: "900" }}>{globalRank ? `#${String(globalRank)}` : "-"}</Text>
              </View>
            </View>
            <Text variant="caption" style={{ color: "#e1dfff", fontSize: 10, marginTop: 12 }}>Build your DUYS community together.</Text>
          </View>
          <View style={{ width: 218, minHeight: 156, padding: 18, borderRadius: 24, backgroundColor: "#171079" }}>
            <Text variant="eyebrow" style={{ color: "#fff", letterSpacing: 0 }}>REFERRALS</Text>
            <Text style={{ color: "#fff", fontSize: 29, fontWeight: "900", marginTop: 18 }}>{team.length.toLocaleString()}</Text>
            <Text variant="caption" style={{ color: "#d8e0ff" }}>Team users</Text>
            <Text variant="caption" style={{ color: "#d8e0ff", marginTop: 6 }}>View team activity</Text>
          </View>
          <View style={{ width: 218, minHeight: 156, padding: 18, borderRadius: 24, backgroundColor: "#171079" }}>
            <Text variant="eyebrow" style={{ color: "#fff", letterSpacing: 0 }}>MINING</Text>
            <Text style={{ color: "#fff", fontSize: 29, fontWeight: "900", marginTop: 18 }}>{display(data?.sessionClaims, "0")}</Text>
            <Text variant="caption" style={{ color: "#d8e0ff" }}>Sessions claimed</Text>
            <Text variant="caption" style={{ color: "#d8e0ff", marginTop: 6 }}>{active ? "Live session" : "Server-tracked"}</Text>
          </View>
        </ScrollView>
      </View>

      <Pressable onPress={() => router.push("/(tabs)/team")} style={{ backgroundColor: "#2915e6", borderRadius: 20, padding: 16, flexDirection: "row", alignItems: "center", gap: 14, overflow: "hidden" }}>
        <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}>
          <AppIcon name="team" color="#15182b" size={25} />
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={{ color: "#fff", fontWeight: "900", fontSize: 18 }}>Invite Friends</Text>
          <Text variant="caption" style={{ color: "#e2e0ff" }}>Grow your DUYS team with eligible referral rewards.</Text>
        </View>
        <Text style={{ color: "#fff", fontSize: 25, fontWeight: "700" }}>&gt;</Text>
      </Pressable>

      <View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <Text variant="title" style={{ fontSize: 21, textTransform: "uppercase" }}>Team</Text>
          <Pressable accessibilityRole="link" onPress={() => router.push("/(tabs)/team")}><Text style={{ color: "#2747c8", fontSize: 14, fontWeight: "700" }}>View team</Text></Pressable>
        </View>
        {team.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 12 }}>
            {team.map((member, index) => (
              <View key={typeof member.id === "string" ? member.id : `team-${index}`} style={{ width: 86, alignItems: "center" }}>
                {typeof member.profilePhotoUrl === "string" ? (
                  <Image source={{ uri: `${apiBase}${member.profilePhotoUrl}` }} style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: "#eef1f8", borderWidth: 3, borderColor: "#fff" }} />
                ) : (
                  <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: "#dce5f2", borderWidth: 3, borderColor: "#fff", alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ color: "#2747c8", fontSize: 17, fontWeight: "900" }}>{initials(typeof member.displayName === "string" ? member.displayName : "DU")}</Text>
                  </View>
                )}
                <Text numberOfLines={1} style={{ marginTop: 6, fontSize: 10, fontWeight: "700", color: "#74798d" }}>
                  {typeof member.displayName === "string" ? member.displayName : "Member"}
                </Text>
              </View>
            ))}
            <Pressable onPress={() => router.push("/(tabs)/team")} style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: "#eef1f8", alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: "#2747c8", fontSize: 11, fontWeight: "900" }}>More</Text>
            </Pressable>
          </ScrollView>
        ) : (
          <Pressable onPress={() => router.push("/(tabs)/team")} style={{ height: 58, borderRadius: 16, backgroundColor: "#eef1f8", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: "#2747c8", fontWeight: "800" }}>Invite your first team member</Text>
          </Pressable>
        )}
      </View>
      {error ? <Text style={{ color: "#ff9b91" }}>{error}</Text> : null}
      <Button label="Refresh account" kind="secondary" onPress={() => void refresh()} />
    </Screen>
  );
}
