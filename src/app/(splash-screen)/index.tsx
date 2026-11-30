import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Animated, Easing, View } from "react-native";
import { ImagesLink } from "@/config/images";
import { resolveStartRoute } from "@/features/auth/session";
import tw from "@/lib/tailwind";

/** Port of feature/splash_screen/splash_screen.dart */
export default function SplashScreen() {
  const [fade] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const t1 = setTimeout(() => {
      Animated.timing(fade, { toValue: 1, duration: 800, easing: Easing.in(Easing.ease), useNativeDriver: true }).start();
    }, 1000);
    // Flutter: Get.offAllNamed(AppRoutes.SIGNINSCREEN) after 3 s. The session check runs during the animation
    // (a signed-in technician goes straight to the tabs); the screen still stays at least 3 s, as in the design.
    let alive = true;
    const minDelay = new Promise((r) => setTimeout(r, 3000));
    Promise.all([resolveStartRoute(), minDelay]).then(([route]) => {
      if (alive) router.replace(route);
    });
    return () => {
      alive = false;
      clearTimeout(t1);
    };
  }, [fade]);

  return (
    <View style={tw`flex-1 bg-white items-center justify-center`}>
      {/* Flutter: transparent 440x180 pill with BoxShadow(0xFFFFB380 @ 30%, blurRadius 200), pre-rendered with
          the same gaussian (sigma = 200 x 0.57735 + 0.5) so it looks identical on iOS, Android and web */}
      <Image source={ImagesLink.splashGlow} style={tw`absolute w-[1182px] h-[922px]`} contentFit="fill" />
      <Animated.View style={{ opacity: fade }}>
        <Image source={ImagesLink.splashLogo} style={tw`w-[293px] h-[200px]`} contentFit="contain" />
      </Animated.View>
    </View>
  );
}
