import { Image } from "expo-image";
import { ComponentProps, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import QueryState from "@/components/ui/QueryState";
import { useAuth } from "@/hooks/useAuth";
import { assetUrl } from "@/lib/asset";
import tw, { colors } from "@/lib/tailwind";
import { errorMsg } from "@/lib/toast";
import LogoutDialog from "../components/LogoutDialog";
import { APP_VERSION, languageLabel } from "../data";
import { go } from "../nav";
import FlutterIcon from "@/components/ui/FlutterIcon";

/** Flutter `Icons.<name>` rendered with FlutterIcon */
type IconSpec = { lib: "flutter"; name: ComponentProps<typeof FlutterIcon>["name"] };

interface MenuItem {
  icon: IconSpec;
  label: string;
  trailingText?: string;
  showChevron?: boolean;
  onTap?: () => void;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

const MenuIcon = ({ icon }: { icon: IconSpec }) =>
  <FlutterIcon name={icon.name} size={18} color={colors.body} />;

/** Port of screen/profile_screen.dart + controller/profile_controller.dart */
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, isLoading, error, refetch, signOut } = useAuth();
  const avatar = assetUrl(user?.avatarUrl);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const sections: MenuSection[] = [
    {
      title: "ACCOUNT",
      items: [
        { icon: { lib: "flutter", name: "person-outline" }, label: "Edit Profile", onTap: () => go("/(main)/edit-profile") },
        { icon: { lib: "flutter", name: "shield_outlined" }, label: "Password & Security", onTap: () => go("/(main)/password-security") },
      ],
    },
    {
      title: "WORKS",
      items: [{ icon: { lib: "flutter", name: "sell_outlined" }, label: "My Works", onTap: () => go("/(main)/my-works") }],
    },
    {
      title: "PREFERENCES",
      items: [
        { icon: { lib: "flutter", name: "translate" }, label: "Language", trailingText: languageLabel(user?.preferredLocale), onTap: () => go("/(main)/language") },
        { icon: { lib: "flutter", name: "notifications-none" }, label: "Notifications", onTap: () => go("/(main)/notification-settings") },
      ],
    },
    {
      title: "SUPPORT & LEGAL",
      items: [
        { icon: { lib: "flutter", name: "help-outline" }, label: "FAQ", onTap: () => go("/(main)/faq") },
        { icon: { lib: "flutter", name: "shield_outlined" }, label: "Privacy Policy", onTap: () => go("/(main)/privacy") },
        { icon: { lib: "flutter", name: "article_outlined" }, label: "Terms of Service", onTap: () => go("/(main)/terms") },
        { icon: { lib: "flutter", name: "info-outline" }, label: `Version ${APP_VERSION}`, showChevron: false },
      ],
    },
  ];

  const onLogout = () => {
    setIsLoggingOut(false);
    setLogoutVisible(true);
  };

  const confirmLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      // POST /auth/logout, then clear the stored session and go to sign-in (always, even if the server call fails)
      await signOut();
      setLogoutVisible(false);
    } catch {
      setIsLoggingOut(false);
      errorMsg("Error", "Could not log out. Please try again.");
    }
  };

  return (
    <>
      <ScrollView
        style={tw`flex-1 bg-screen`}
        contentContainerStyle={{ paddingLeft: 16, paddingTop: insets.top + 16, paddingRight: 16, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
      >
        <AppText weight="bold" cls="text-[28px] text-ink">
          Profile
        </AppText>
        <View style={tw`h-3`} />

        {/* Avatar + name (the "Premium plan" line has no technician source: hidden, Q-48) */}
        {user ? (
          <View style={tw`items-center`}>
            <View style={tw`w-24 h-24 rounded-full bg-line overflow-hidden`}>
              {avatar ? <Image source={{ uri: avatar }} style={tw`w-24 h-24`} contentFit="cover" /> : null}
            </View>
            <AppText weight="bold" cls="text-xl text-primary mt-[10px]">
              {user.name}
            </AppText>
          </View>
        ) : (
          <QueryState isLoading={isLoading} error={error} onRetry={refetch} cls="flex-none" />
        )}
        <View style={tw`h-3`} />

        {sections.map((section) => (
          <View key={section.title} style={tw`pb-3`}>
            <AppText weight="semibold" cls="text-xs text-muted" style={{ letterSpacing: 0.3 }}>
              {section.title}
            </AppText>
            <View style={tw`h-1.5`} />
            <View style={tw`bg-white rounded-[14px] border border-line`}>
              {section.items.map((item) => (
                <Pressable
                  key={item.label}
                  onPress={item.onTap}
                  style={({ pressed }) => [tw`px-3 py-3 flex-row items-center rounded-[14px]`, pressed && tw`bg-black/5`]}
                >
                  <MenuIcon icon={item.icon} />
                  <AppText weight="bold" cls="flex-1 ml-[10px] text-sm text-ink">
                    {item.label}
                  </AppText>
                  {item.trailingText ? (
                    <>
                      <AppText weight="bold" cls="text-[13px] text-ink">
                        {item.trailingText}
                      </AppText>
                      <View style={tw`w-1`} />
                    </>
                  ) : null}
                  {item.showChevron !== false ? <FlutterIcon name="chevron-right" size={20} color={colors.body} /> : null}
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        <View style={tw`h-1`} />

        {/* Log out */}
        <Pressable
          onPress={onLogout}
          style={({ pressed }) => [
            tw`h-12 w-full rounded-xl bg-danger-soft border border-danger flex-row items-center justify-center`,
            pressed && { opacity: 0.85 },
          ]}
        >
          <FlutterIcon name="logout" size={18} color={colors.danger} />
          <AppText weight="bold" cls="text-[15px] text-danger ml-2">
            Log Out
          </AppText>
        </Pressable>
      </ScrollView>

      <LogoutDialog
        visible={logoutVisible}
        isLoggingOut={isLoggingOut}
        onCancel={() => setLogoutVisible(false)}
        onConfirm={confirmLogout}
      />
    </>
  );
}
