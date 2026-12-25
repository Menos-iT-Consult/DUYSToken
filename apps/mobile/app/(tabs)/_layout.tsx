import { useEffect, useRef, useState } from "react";
import { router, Tabs } from "expo-router";
import { DeviceEventEmitter, Text, View } from "react-native";
import { MINING_RESTART_AFTER_HOURS } from "@duys/shared";
import { AppIcon, type AppIconName, colors } from "../../components/ui";
import { api } from "../../lib/api";

const icons: Record<string, AppIconName> = {
  dashboard: "home",
  tasks: "tasks",
  mine: "mine",
  team: "team",
  profile: "profile"
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export default function TabLayout() {
  const [authorized, setAuthorized] = useState(false);
  const [mineRestartEligible, setMineRestartEligible] = useState(false);
  const [mineBusy, setMineBusy] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error" | "info"; message: string } | null>(null);
  const mineBusyRef = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(type: "success" | "error" | "info", message: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ type, message });
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }

  async function activateMining() {
    if (mineBusyRef.current) return;
    mineBusyRef.current = true;
    setMineBusy(true);
    try {
      const status = await api.dashboard();
      if (!isRecord(status) ||
          typeof status.active !== "boolean" ||
          typeof status.availableToClaim !== "boolean" ||
          typeof status.restartEligible !== "boolean") {
        throw new Error("The server returned an invalid mining status.");
      }
      const restartEligible = status.restartEligible === true;
      setMineRestartEligible(restartEligible);

      if (status.active === true && !restartEligible) {
        showToast("info", `Mining can be restarted after ${MINING_RESTART_AFTER_HOURS} hours.`);
        return;
      }

      if (restartEligible || status.availableToClaim === true) {
        const result = await api.claimSession(restartEligible);
        if (typeof result.amount !== "string") {
          throw new Error("The mining response did not include the claimed reward.");
        }
        showToast("success", restartEligible
          ? `${result.amount} DUYS added. Your next mining session has started.`
          : `${result.amount} DUYS added to your balance.`);
      } else {
        await api.startSession();
        showToast("success", "Mining session started.");
      }

      const updated = await api.dashboard();
      if (!isRecord(updated) || typeof updated.restartEligible !== "boolean") {
        throw new Error("The server returned an invalid mining status.");
      }
      setMineRestartEligible(updated.restartEligible === true);
      DeviceEventEmitter.emit("duys:mining-updated");
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Could not update mining.");
    } finally {
      mineBusyRef.current = false;
      setMineBusy(false);
    }
  }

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
        .catch(() => {
          if (active) console.warn("Could not refresh mining eligibility.");
        });
    };
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [authorized]);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  if (!authorized) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  return (
    <View style={{ flex: 1 }}>
      <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#777b8c",
        tabBarInactiveTintColor: "#777b8c",
        tabBarStyle: {
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 76,
          paddingBottom: 7,
          paddingTop: 7,
          borderTopWidth: 1,
          borderTopColor: "#ececf3",
          backgroundColor: "#ffffff",
          elevation: 12,
          shadowColor: "#15182b"
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "700" },
        tabBarIcon: ({ color }) => {
          if (route.name === "mine") {
            return (
              <View style={{ width: 58, height: 58, marginTop: -28, borderRadius: 18, backgroundColor: mineRestartEligible ? "#F4C542" : "#20b879", borderWidth: 5, borderColor: "#ffffff", alignItems: "center", justifyContent: "center", opacity: mineBusy ? 0.6 : 1, transform: [{ rotate: "45deg" }] }}>
                <View style={{ transform: [{ rotate: "-45deg" }] }}>
                  <AppIcon name={icons.mine} color={mineRestartEligible ? "#15182b" : "#ffffff"} size={23} />
                </View>
              </View>
            );
          }
          return <AppIcon name={icons[route.name]} color={color} size={21} />;
        }
      })}
    >
      <Tabs.Screen name="dashboard" options={{ title: "Home" }} />
      <Tabs.Screen name="tasks" options={{ title: "Tasks" }} />
      <Tabs.Screen name="mine" options={{ title: "Mine" }} listeners={{ tabPress: (event) => { event.preventDefault(); void activateMining(); } }} />
      <Tabs.Screen name="team" options={{ title: "Team" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
      <Tabs.Screen name="leaderboard" options={{ href: null }} />
      <Tabs.Screen name="referrals" options={{ href: null }} />
      </Tabs>
      {toast && (
        <View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            bottom: 92,
            zIndex: 20,
            minHeight: 48,
            justifyContent: "center",
            paddingHorizontal: 16,
            paddingVertical: 10,
            borderRadius: 14,
            backgroundColor: toast.type === "error" ? "#7b252d" : toast.type === "success" ? "#126345" : "#10142e",
            elevation: 8
          }}
        >
          <Text style={{ color: "#ffffff", fontSize: 13, fontWeight: "700", lineHeight: 18 }}>{toast.message}</Text>
        </View>
      )}
    </View>
  );
}
