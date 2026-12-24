import { useEffect, useState } from "react";
import { router, Tabs } from "expo-router";
import { Modal, Pressable, Text, View } from "react-native";
import { colors } from "../../components/ui";
import { api } from "../../lib/api";

const icons: Record<string, string> = {
  dashboard: "D",
  tasks: "T",
  leaderboard: "L",
  referrals: "R",
  profile: "P"
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export default function TabLayout() {
  const [authorized, setAuthorized] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void api.currentUser()
      .then((result) => {
        const user = isRecord(result.user) ? result.user : null;
        if (active && typeof user?.countryCode === "string") setAuthorized(true);
        else if (active) router.replace("/");
      })
      .catch(() => {
        if (active) router.replace("/");
      });
    return () => { active = false; };
  }, []);

  if (!authorized) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  return (
    <View style={{ flex: 1 }}>
      <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 66,
          paddingBottom: 8,
          paddingTop: 7
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "700" },
        tabBarIcon: ({ color }) => (
          <Text style={{ color, fontSize: 17, fontWeight: "700" }}>{icons[route.name]}</Text>
        )
      })}
    >
      <Tabs.Screen name="dashboard" options={{ title: "Home" }} />
      <Tabs.Screen name="tasks" options={{ title: "Tasks" }} />
      <Tabs.Screen name="leaderboard" options={{ title: "Ranks" }} />
      <Tabs.Screen name="referrals" options={{ title: "Invite" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
      </Tabs>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open navigation menu"
        onPress={() => setMenuOpen(true)}
        style={{
          position: "absolute",
          right: 18,
          top: 18,
          zIndex: 50,
          width: 44,
          height: 44,
          borderRadius: 14,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.accent,
          borderWidth: 1,
          borderColor: colors.accent
        }}
      >
        <View style={{ width: 18, gap: 4 }}>
          <View style={{ height: 2, borderRadius: 1, backgroundColor: colors.accentText }} />
          <View style={{ height: 2, borderRadius: 1, backgroundColor: colors.accentText }} />
          <View style={{ height: 2, borderRadius: 1, backgroundColor: colors.accentText }} />
        </View>
      </Pressable>
      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "#0008" }} onPress={() => setMenuOpen(false)}>
          <View style={{
            width: "82%",
            maxWidth: 320,
            height: "100%",
            backgroundColor: colors.surface,
            borderRightWidth: 1,
            borderRightColor: colors.border,
            paddingTop: 54,
            paddingHorizontal: 16
          }}>
            <Text style={{ color: colors.text, fontSize: 20, fontWeight: "800", marginBottom: 18 }}>DUYS</Text>
            {[
              ["dashboard", "Dashboard", "/(tabs)/dashboard"],
              ["tasks", "Mining tasks", "/(tabs)/tasks"],
              ["leaderboard", "Leaderboard", "/(tabs)/leaderboard"],
              ["referrals", "Referrals", "/(tabs)/referrals"],
              ["profile", "Profile", "/(tabs)/profile"]
            ].map(([key, label, path]) => (
              <Pressable
                key={key}
                onPress={() => {
                  setMenuOpen(false);
                  router.push(path);
                }}
                style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 10 }}
              >
                <View style={{ width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceRaised }}>
                  <Text style={{ color: colors.accent, fontSize: 12, fontWeight: "800" }}>{icons[key]}</Text>
                </View>
                <Text style={{ color: colors.text, fontSize: 14, fontWeight: "700" }}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}
