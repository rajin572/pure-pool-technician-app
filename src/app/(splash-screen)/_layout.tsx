import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function SplashLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, animation: "fade" }} />
    </>
  );
}
