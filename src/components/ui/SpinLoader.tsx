import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

interface SpinLoaderProps {
  /** side of the drop's square body in px (the drop is a little taller) */
  size?: number;
}

/**
 * Project loader, same idea as the admin dashboard and website: the Pure Pool water drop
 * filling and draining. Built from Views + Reanimated (no react-native-svg in this app):
 * a rounded square rotated 45deg gives the drop, the water sits in a counter-rotated layer.
 */
export default function SpinLoader({ size = 44 }: SpinLoaderProps) {
  const level = useSharedValue(0);
  const wave = useSharedValue(0);
  const bob = useSharedValue(0);

  useEffect(() => {
    level.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.ease) }), -1, true);
    wave.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.ease) }), -1, true);
    bob.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [level, wave, bob]);

  const inner = size * 1.6; // counter-rotated layer, big enough to cover the rotated body
  const travel = size * 0.62;

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: travel - level.value * travel * 2 }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: travel - level.value * travel * 2 - 5 - wave.value * 6 }],
  }));
  const bobStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -bob.value * 3 }] }));

  return (
    <Animated.View
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={[{ width: size * 1.5, height: size * 1.5, alignItems: "center", justifyContent: "center" }, bobStyle]}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderTopLeftRadius: 0,
          borderWidth: 2.5,
          borderColor: "#1668D6",
          backgroundColor: "#E8F4FD",
          overflow: "hidden",
          transform: [{ rotate: "45deg" }, { translateY: size * 0.08 }],
        }}
      >
        <View
          style={{
            position: "absolute",
            width: inner,
            height: inner,
            left: (size - inner) / 2 - 2.5,
            top: (size - inner) / 2 - 2.5,
            transform: [{ rotate: "-45deg" }],
          }}
        >
          <Animated.View
            style={[{ position: "absolute", left: 0, right: 0, top: inner / 2, height: inner, backgroundColor: "#38C6F4", opacity: 0.45 }, backStyle]}
          />
          <Animated.View style={[{ position: "absolute", left: 0, right: 0, top: inner / 2, height: inner }, frontStyle]}>
            <LinearGradient colors={["#38C6F4", "#1668D6"]} style={{ flex: 1 }} />
          </Animated.View>
        </View>
      </View>
    </Animated.View>
  );
}
