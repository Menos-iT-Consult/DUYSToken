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
  const [mineRestartEligible, setMineRestartEligible] = useState(false);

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

  useEffect(() => {
    if (!authorized) return;
    let active = true;
    const refresh = () => {
      void api.dashboard()
        .then((data) => {
          if (active) setMineRestartEligible(data.restartEligible === true);
        })
        .catch(() => undefined);
    };
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [authorized]);

  if (!authorized) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  return (
    <View style={{ flex: 1 }}>
      <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#74798d",
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: "#ffffff",
          borderTopColor: colors.border,
          height: 72,
          paddingBottom: 10,
          paddingTop: 8
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "700" },
        tabBarIcon: ({ color, focused }) => {
          if (route.name === "mine") {
            return (
              <View style={{ width: 58, height: 58, marginTop: -28, borderRadius: 18, backgroundColor: mineRestartEligible ? "#F4C542" : "#2747C8", borderWidth: 5, borderColor: "#f7f8fc", alignItems: "center", justifyContent: "center", transform: [{ rotate: "45deg" }] }}>
                <Text style={{ color: "#fff", fontSize: 20, fontWeight: "900", transform: [{ rotate: "-45deg" }] }}>S</Text>
              </View>
            );
          }
          return <Text style={{ color: "#74798d", opacity: focused ? 1 : 0.65, fontSize: 11, fontWeight: "800" }}>{icons[route.name]}</Text>;
        }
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
