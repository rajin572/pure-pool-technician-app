import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from "react-native";
import { AppText, fontFamily } from "@/components/ui/AppText";
import tw, { colors } from "@/lib/tailwind";
import { FLUTTER_INPUT } from "@/lib/flutterText";
import DialogShell from "./DialogShell";
import FlutterIcon from "@/components/ui/FlutterIcon";

export const CONFIRM_WORD = "DELETE";

interface Props {
  visible: boolean;
  text: string;
  onChangeText: (v: string) => void;
  isDeleting: boolean;
  canDelete: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const Bullet = ({ text }: { text: string }) => (
  <View style={tw`flex-row items-center`}>
    <FlutterIcon name="close" size={16} color={colors.danger} />
    <AppText weight="medium" cls="flex-1 ml-2 text-[13px] text-body">
      {text}
    </AppText>
  </View>
);

/** Port of DeleteAccountDialog in controller/password_security_controller.dart */
export default function DeleteAccountDialog({ visible, text, onChangeText, isDeleting, canDelete, onCancel, onConfirm }: Props) {
  const [focused, setFocused] = useState(false);
  const enabled = canDelete && !isDeleting;

  return (
    <DialogShell visible={visible} onDismiss={onCancel} barrierDismissible={false}>
      <ScrollView contentContainerStyle={tw`pt-6 px-5 pb-5`} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={tw`items-center`}>
          <View style={tw`w-16 h-16 rounded-full bg-danger-soft items-center justify-center`}>
            <FlutterIcon name="delete-outline" size={30} color={colors.danger} />
          </View>
          <AppText weight="bold" cls="text-xl text-ink mt-4">
            Delete Account?
          </AppText>
          <AppText weight="medium" cls="text-sm text-muted text-center mt-2">
            Our team will review your request and confirm by email.
          </AppText>
        </View>

        <View style={tw`mt-4 w-full p-3 rounded-xl bg-danger-soft`}>
          <Bullet text="Your profile and personal data" />
          <View style={tw`h-1.5`} />
          <Bullet text="All pools and maintenance schedule" />
          <View style={tw`h-1.5`} />
          <Bullet text="Invoices, documents and contracts" />
        </View>

        <AppText weight="medium" cls="text-[13px] text-body mt-4">
          {"Type "}
          <AppText weight="bold" cls="text-danger">
            {CONFIRM_WORD}
          </AppText>
          {" to confirm"}
        </AppText>
        {/* Flutter isDense TextField: measured 37px tall including the outline */}
        <TextInput
          value={text}
          onChangeText={onChangeText}
          editable={!isDeleting}
          autoCapitalize="characters"
          placeholder={CONFIRM_WORD}
          placeholderTextColor={colors.placeholder}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[FLUTTER_INPUT, [
            tw`mt-1.5 h-[37px] px-3 py-0 rounded-[10px] border text-sm text-ink`,
            { fontFamily: fontFamily(text ? "semibold" : "regular"), borderColor: focused ? colors.danger : colors.line },
          ]]}
        />

        <View style={tw`flex-row mt-5`}>
          <Pressable
            disabled={isDeleting}
            onPress={onCancel}
            style={tw`flex-1 h-[46px] rounded-xl border border-line items-center justify-center`}
          >
            <AppText weight="bold" cls="text-sm text-ink">
              Cancel
            </AppText>
          </Pressable>
          <View style={tw`w-3`} />
          <Pressable
            disabled={!enabled}
            onPress={onConfirm}
            style={[
              tw`flex-1 h-[46px] rounded-xl items-center justify-center`,
              { backgroundColor: enabled ? colors.danger : "rgba(229,72,77,0.35)" },
            ]}
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <AppText weight="bold" cls="text-sm text-white">
                Delete
              </AppText>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </DialogShell>
  );
}
