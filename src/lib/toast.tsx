import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";
import Toast, { ToastConfig, ToastConfigParams } from "react-native-toast-message";
import { AppText } from "@/components/ui/AppText";
import tw, { colors } from "@/lib/tailwind";

export const successMsg = (title: string, message?: string) =>
  Toast.show({ type: "success", text1: title, text2: message, position: "top", visibilityTime: 3000 });

export const errorMsg = (title: string, message?: string) =>
  Toast.show({ type: "error", text1: title, text2: message, position: "top", visibilityTime: 4000 });

const ToastCard = ({
  text1,
  text2,
  color,
  icon,
}: ToastConfigParams<unknown> & { color: string; icon: "checkmark-circle" | "alert-circle" }) => (
  <View
    style={[
      tw`w-[90%] bg-white rounded-2xl p-4 flex-row items-center gap-3 my-2 border-l-4 shadow-lg`,
      { borderLeftColor: color },
    ]}
  >
    <Ionicons name={icon} size={26} color={color} />
    <View style={tw`flex-1`}>
      {text1 ? (
        <AppText weight="bold" cls="text-sm text-ink">
          {text1}
        </AppText>
      ) : null}
      {text2 ? (
        <AppText weight="medium" cls="text-xs text-muted mt-0.5">
          {text2}
        </AppText>
      ) : null}
    </View>
  </View>
);

/** Pass to <Toast config={toastConfig} /> in the root layout. */
export const toastConfig: ToastConfig = {
  success: (p) => <ToastCard {...p} color={colors.success} icon="checkmark-circle" />,
  error: (p) => <ToastCard {...p} color={colors.danger} icon="alert-circle" />,
};
