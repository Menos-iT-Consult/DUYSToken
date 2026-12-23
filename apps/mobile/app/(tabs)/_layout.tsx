import { Tabs } from "expo-router";
import { Text } from "react-native";
import { colors } from "../../components/ui";

const icons: Record<string, string> = {
  dashboard: "◈",
  ads: "▶",
  leaderboard: "★",
  referrals: "↗",
  profile: "●"
};

export default function TabLayout() {
  return (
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
      <Tabs.Screen name="ads" options={{ title: "Ads" }} />
      <Tabs.Screen name="leaderboard" options={{ title: "Ranks" }} />
      <Tabs.Screen name="referrals" options={{ title: "Invite" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
