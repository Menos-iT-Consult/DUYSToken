import { useEffect, useState } from "react";
import { router, Tabs } from "expo-router";
import { Text, View } from "react-native";
import { colors } from "../../components/ui";
import { api } from "../../lib/api";

const icons: Record<string, string> = {
  dashboard: "H",
  tasks: "T",
  mine: "M",
  team: "T",
  profile: "P"
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export default function TabLayout() {
  const [authorized, setAuthorized] = useState(false);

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
      <Tabs.Screen name="mine" options={{ title: "Mine" }} />
      <Tabs.Screen name="team" options={{ title: "Team" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
      <Tabs.Screen name="leaderboard" options={{ href: null }} />
      <Tabs.Screen name="referrals" options={{ href: null }} />
      </Tabs>
    </View>
  );
}
