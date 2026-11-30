import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colors } from "@/lib/tailwind";

/** Every pushed (non-tab) screen of the app: profile sub-pages, details, service requests. */
export default function MainLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, animation: "slide_from_right", contentStyle: { backgroundColor: colors.screen } }} />
    </>
  );
}
