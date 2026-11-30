import { useFonts } from "expo-font";
import { SplashScreen, Stack } from "expo-router";
import { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { Provider } from "react-redux";
import { toastConfig } from "@/lib/toast";
import { store } from "@/store/store";

// Keep the native splash visible until the fonts are loaded
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Same Onest/Inter/Barlow files GoogleFonts downloads at runtime in the Flutter app (fonts.gstatic.com, sha256-checked).
  // Fonts load here (not in index.tsx) so every entry point - deep links, web URLs - renders with Onest/Inter/Barlow
  const [fontsLoaded, fontError] = useFonts({
    Onest_400Regular: require("../../assets/fonts/Onest-400.ttf"),
    Onest_500Medium: require("../../assets/fonts/Onest-500.ttf"),
    Onest_600SemiBold: require("../../assets/fonts/Onest-600.ttf"),
    Onest_700Bold: require("../../assets/fonts/Onest-700.ttf"),
    Inter_400Regular: require("../../assets/fonts/Inter-400.ttf"),
    Inter_500Medium: require("../../assets/fonts/Inter-500.ttf"),
    Inter_600SemiBold: require("../../assets/fonts/Inter-600.ttf"),
    Inter_700Bold: require("../../assets/fonts/Inter-700.ttf"),
    Barlow_400Regular: require("../../assets/fonts/Barlow-400.ttf"),
    Barlow_500Medium: require("../../assets/fonts/Barlow-500.ttf"),
    Barlow_600SemiBold: require("../../assets/fonts/Barlow-600.ttf"),
    Barlow_700Bold: require("../../assets/fonts/Barlow-700.ttf"),
    // Flutter SDK FlutterIcon font (exact Icons.* glyphs, see components/ui/FlutterIcon.tsx)
    FlutterMaterialIcons: require("../../assets/fonts/FlutterMaterialIcons.otf"),
  });
  const ready = fontsLoaded || !!fontError;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Provider store={store}>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
            <Stack.Screen name="index" options={{ animation: "none" }} />
            <Stack.Screen name="(splash-screen)" options={{ animation: "fade" }} />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
            <Stack.Screen name="(main)" />
          </Stack>
          <Toast config={toastConfig} />
        </Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
