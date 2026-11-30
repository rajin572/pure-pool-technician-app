import { Fragment, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useUpdateMeMutation } from "@/api/authApi";
import type { NotificationPreferences } from "@/api/types";
import { AppText } from "@/components/ui/AppText";
import QueryState from "@/components/ui/QueryState";
import { AuthCheckbox } from "@/features/auth/components";
import { useAuth } from "@/hooks/useAuth";
import { getErrorMessage } from "@/lib/errors";
import tw from "@/lib/tailwind";
import { errorMsg } from "@/lib/toast";
import SubScreen from "../components/SubScreen";

const OPTIONS: { key: keyof NotificationPreferences; label: string; hint: string }[] = [
  { key: "push", label: "Push notifications", hint: "Alerts on this phone" },
  { key: "email", label: "Email notifications", hint: "Messages sent to your email address" },
  { key: "visitReminders", label: "Visit reminders", hint: "Upcoming and changed visits" },
  { key: "reports", label: "Reports", hint: "Report reviews and returned reports" },
  { key: "billing", label: "Billing", hint: "Payments and invoices" },
];

/** Notification preferences (`PATCH /auth/me { notificationPreferences }`, merged server-side). Built in the app's own list-card style. */
export default function NotificationSettingsScreen() {
  const { user, isLoading, error, refetch } = useAuth();
  const [updateMe] = useUpdateMeMutation();
  // value shown while a PATCH is in flight (dropped again if it fails)
  const [pending, setPending] = useState<NotificationPreferences>({});

  const valueOf = (key: keyof NotificationPreferences) => pending[key] ?? user?.notificationPreferences?.[key] ?? true;

  const toggle = async (key: keyof NotificationPreferences) => {
    if (pending[key] !== undefined) return;
    const next = !valueOf(key);
    setPending((p) => ({ ...p, [key]: next }));
    try {
      await updateMe({ notificationPreferences: { [key]: next } }).unwrap();
    } catch (e) {
      errorMsg("Error", getErrorMessage(e));
    } finally {
      setPending((p) => {
        const rest = { ...p };
        delete rest[key];
        return rest;
      });
    }
  };

  return (
    <SubScreen title="Notifications">
      {!user ? (
        <QueryState isLoading={isLoading} error={error} onRetry={refetch} />
      ) : (
        <ScrollView contentContainerStyle={tw`px-4 pt-4 pb-6`}>
          <View style={tw`bg-white rounded-[14px] border border-line overflow-hidden`}>
            {OPTIONS.map((o, i) => (
              <Fragment key={o.key}>
                <Pressable
                  onPress={() => toggle(o.key)}
                  style={({ pressed }) => [tw`px-3 py-3 flex-row items-center`, pressed && tw`bg-black/5`]}
                >
                  <View style={tw`flex-1`}>
                    <AppText weight="bold" cls="text-sm text-ink">
                      {o.label}
                    </AppText>
                    <AppText weight="medium" cls="text-xs text-muted mt-0.5">
                      {o.hint}
                    </AppText>
                  </View>
                  <AuthCheckbox checked={valueOf(o.key)} onPress={() => toggle(o.key)} radius={6} uncheckedBorderColor="#1668D6" checkedBorder />
                </Pressable>
                {i !== OPTIONS.length - 1 ? <View style={tw`h-px bg-line`} /> : null}
              </Fragment>
            ))}
          </View>
        </ScrollView>
      )}
    </SubScreen>
  );
}
