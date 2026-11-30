import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useUpdateMeMutation } from "@/api/authApi";
import type { Locale } from "@/api/types";
import { AppText } from "@/components/ui/AppText";
import QueryState from "@/components/ui/QueryState";
import { useAuth } from "@/hooks/useAuth";
import { getErrorMessage } from "@/lib/errors";
import tw from "@/lib/tailwind";
import { errorMsg } from "@/lib/toast";
import SubScreen from "../components/SubScreen";
import { LANGUAGES } from "../data";

/** Port of screen/language_screen.dart + controller/language_controller.dart (saved as `preferredLocale`; no translations yet) */
export default function LanguageScreen() {
  const { user, isLoading, error, refetch } = useAuth();
  const [updateMe] = useUpdateMeMutation();
  // shown immediately while the PATCH is in flight; dropped again if it fails
  const [pending, setPending] = useState<Locale | null>(null);
  const selected = pending ?? user?.preferredLocale;

  const choose = async (code: Locale) => {
    if (pending || code === user?.preferredLocale) return;
    setPending(code);
    try {
      await updateMe({ preferredLocale: code }).unwrap();
    } catch (e) {
      errorMsg("Error", getErrorMessage(e));
    } finally {
      setPending(null);
    }
  };

  return (
    <SubScreen title="Language">
      {!user ? (
        <QueryState isLoading={isLoading} error={error} onRetry={refetch} />
      ) : (
        <ScrollView style={tw`flex-1`} contentContainerStyle={tw`px-4 pt-4 pb-6`}>
          {LANGUAGES.map(({ label, code }) => {
            const isSelected = code === selected;
            return (
              <Pressable key={code} onPress={() => choose(code)} style={tw`py-[10px] px-1 rounded-lg flex-row items-center`}>
                <View
                  style={[
                    tw`w-[18px] h-[18px] rounded-full items-center justify-center`,
                    { borderWidth: isSelected ? 2 : 1.5, borderColor: isSelected ? "#1668D6" : "#D1D5DB" },
                  ]}
                >
                  {isSelected ? <View style={tw`w-2 h-2 rounded-full bg-primary`} /> : null}
                </View>
                <AppText weight="semibold" cls="ml-3 text-sm text-ink">
                  {label}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </SubScreen>
  );
}
