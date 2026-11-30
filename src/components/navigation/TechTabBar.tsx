import MaskedView from "@react-native-masked-view/masked-view";
import type { Tabs } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Asset } from "expo-asset";
import { ComponentProps, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { GradientText, GradientView } from "@/components/ui/Gradient";
import SvgIcon from "@/components/ui/SvgIcon";
import { ImagesLink } from "@/config/images";
import QuickActionSheet from "@/features/quick-action/QuickActionSheet";
import tw, { brandGradient } from "@/lib/tailwind";

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

const ITEMS: Record<string, { label: string; icon: number; activeIcon: number }> = {
  index: { label: "Home", icon: ImagesLink.home, activeIcon: ImagesLink.homeActive },
  schedule: { label: "Schedule", icon: ImagesLink.schedule, activeIcon: ImagesLink.scheduleActive },
  chat: { label: "Chat", icon: ImagesLink.chat, activeIcon: ImagesLink.chatActive },
  profile: { label: "Profile", icon: ImagesLink.profile, activeIcon: ImagesLink.profileActive },
};

const ICON = 28; // intrinsic size of the nav SVGs (Flutter SvgPicture default size)

/** Active nav icon: Flutter ShaderMask(brand gradient) over the SVG tinted white. */
function GradientIcon({ source }: { source: number }) {
  if (Platform.OS === "web") {
    // MaskedView has no web implementation: CSS mask with the SVG over the brand gradient (preview parity)
    const uri = Asset.fromModule(source).uri;
    const webStyle = {
      width: ICON,
      height: ICON,
      backgroundImage: `linear-gradient(90deg, ${brandGradient.join(", ")})`,
      maskImage: `url("${uri}")`,
      WebkitMaskImage: `url("${uri}")`,
      maskSize: "contain",
      WebkitMaskSize: "contain",
    } as unknown as object;
    return <View style={webStyle} />;
  }
  return (
    <MaskedView style={{ width: ICON, height: ICON }} maskElement={<SvgIcon source={source} size={ICON} tintColor="#000000" />}>
      <LinearGradient colors={brandGradient} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ width: ICON, height: ICON }} />
    </MaskedView>
  );
}

/**
 * Port of feature/navigation_bar/NavigationBar.dart (technician): white bar under the screens,
 * padding 4 (+ bottom inset), Home · Schedule · [+] · Chat · Profile. The centre "+" (73x58, gradient
 * topLeft -> bottomRight) opens the Quick Action bottom sheet.
 */
export default function TechTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [sheetOpen, setSheetOpen] = useState(false);

  const renderItem = (name: string) => {
    const index = state.routes.findIndex((r) => r.name === name);
    const route = state.routes[index];
    const item = ITEMS[name];
    if (!route || !item) return null;
    const active = state.index === index;
    const onPress = () => {
      const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
      if (!active && !event.defaultPrevented) navigation.navigate(route.name, route.params);
    };
    return (
      <Pressable
        key={route.key}
        onPress={onPress}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        style={tw`flex-1 h-[58px] items-center justify-center`}
      >
        {active ? <GradientIcon source={item.activeIcon} /> : <SvgIcon source={item.icon} size={ICON} />}
        {active ? (
          <GradientText weight="bold" cls="text-xs" maxFontSizeMultiplier={1.1}>
            {item.label}
          </GradientText>
        ) : (
          <AppText weight="bold" cls="text-xs text-nav-muted" maxFontSizeMultiplier={1.1}>
            {item.label}
          </AppText>
        )}
      </Pressable>
    );
  };

  return (
    <>
      <View style={[tw`w-full bg-white flex-row items-center p-1`, { paddingBottom: 4 + insets.bottom }]}>
        {renderItem("index")}
        {renderItem("schedule")}
        <Pressable onPress={() => setSheetOpen(true)} style={tw`w-[73px] h-[58px] mx-0.5`}>
          <GradientView
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            cls="flex-1 rounded-full p-[15px] items-center justify-center"
          >
            <SvgIcon source={ImagesLink.plus} size={28} />
          </GradientView>
        </Pressable>
        {renderItem("chat")}
        {renderItem("profile")}
      </View>
      <QuickActionSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} />
    </>
  );
}
