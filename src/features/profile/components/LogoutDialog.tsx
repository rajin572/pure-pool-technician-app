import { ActivityIndicator, Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import tw, { colors } from "@/lib/tailwind";
import DialogShell from "./DialogShell";
import FlutterIcon from "@/components/ui/FlutterIcon";

interface Props {
  visible: boolean;
  isLoggingOut: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Port of widgets/logout_dialog.dart (cannot be dismissed while logging out, like PopScope). */
export default function LogoutDialog({ visible, isLoggingOut, onCancel, onConfirm }: Props) {
  return (
    <DialogShell visible={visible} onDismiss={() => !isLoggingOut && onCancel()}>
      <View style={tw`pt-6 px-5 pb-5 items-center`}>
        <View style={tw`w-16 h-16 rounded-full bg-danger-soft items-center justify-center`}>
          <FlutterIcon name="logout" size={28} color={colors.danger} />
        </View>
        <AppText weight="bold" cls="text-xl text-ink mt-4">
          Log Out?
        </AppText>
        <AppText weight="medium" cls="text-sm text-muted text-center mt-2">
          Are you sure you want to log out of your account?
        </AppText>
        <View style={tw`self-stretch flex-row mt-5`}>
          <Pressable
            disabled={isLoggingOut}
            onPress={onCancel}
            style={tw`flex-1 h-[46px] rounded-xl border border-line items-center justify-center`}
          >
            <AppText weight="bold" cls="text-sm text-ink">
              Cancel
            </AppText>
          </Pressable>
          <View style={tw`w-3`} />
          <Pressable
            disabled={isLoggingOut}
            onPress={onConfirm}
            style={[
              tw`flex-1 h-[46px] rounded-xl items-center justify-center`,
              { backgroundColor: isLoggingOut ? "rgba(229,72,77,0.6)" : colors.danger },
            ]}
          >
            {isLoggingOut ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <AppText weight="bold" cls="text-sm text-white">
                Log Out
              </AppText>
            )}
          </Pressable>
        </View>
      </View>
    </DialogShell>
  );
}
