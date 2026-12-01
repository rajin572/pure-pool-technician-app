import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import TechTabBar from "@/components/navigation/TechTabBar";
import RealtimeBridge from "@/features/realtime/RealtimeBridge";
import useLocationHeartbeat from "@/features/realtime/useLocationHeartbeat";
import { colors } from "@/lib/tailwind";

/**
 * Port of NavigationBar.dart (technician): Column[ IndexedStack(Home, Schedule, Chat, Profile), bottom nav ].
 * The bar sits below the screens (not floating).
 */
export default function TabsLayout() {
  useLocationHeartbeat(); // foreground position for the office's team map (Q-39)
  return (
    <>
      <StatusBar style="dark" />
      {/* signed-in area: one live Socket.IO connection for notifications and chat */}
      <RealtimeBridge />
      <Tabs
        tabBar={(props) => <TechTabBar {...props} />}
        screenOptions={{ headerShown: false, animation: "none", sceneStyle: { backgroundColor: colors.screen } }}
      >
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Screen name="schedule" options={{ title: "Schedule" }} />
        <Tabs.Screen name="chat" options={{ title: "Chat" }} />
        <Tabs.Screen name="profile" options={{ title: "Profile" }} />
      </Tabs>
    </>
  );
}
