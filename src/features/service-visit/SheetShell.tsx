import { ReactNode } from "react";
import { KeyboardAvoidingView, KeyboardTypeOptions, Modal, Pressable, ScrollView, TextInput, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { AppText, fontFamily } from "@/components/ui/AppText";
import tw from "@/lib/tailwind";
import { FLUTTER_INPUT } from "@/lib/flutterText";
import { toastConfig } from "@/lib/toast";
import FlutterIcon from "@/components/ui/FlutterIcon";

/** Port of feature/service_visit/widgets/sheet_shell.dart */
export const SheetColors = {
  bg: "#F9FAFB",
  dark: "#1B1C1C",
  primary: "#1668D6",
  border: "#E5E8EA",
  hint: "#9CA3AF",
  grey: "#5E6062",
  lightBlue: "#EAF3FF",
} as const;

interface SheetShellProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/** `Get.bottomSheet(sheet, isScrollControlled: true)` + SheetShell chrome. Children mount only while visible, so their state resets per open (like a fresh Flutter sheet). */
export function SheetShell({ visible, onClose, title, children }: SheetShellProps) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const maxHeight = height * 0.92 - insets.top;

  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={tw`flex-1 justify-end bg-black/54`}>
        <Pressable style={tw`absolute top-0 left-0 right-0 bottom-0`} onPress={onClose} />
        <View style={[tw`bg-screen rounded-t-[28px] items-stretch`, { maxHeight, paddingBottom: insets.bottom }]}>
          <View style={tw`items-center`}>
            <View style={tw`h-[5px]`} />
            <View style={tw`w-9 h-1 rounded-sm bg-line-strong`} />
          </View>
          <View style={tw`pl-4 pr-4 pt-2 items-end`}>
            <Pressable onPress={onClose} style={tw`w-8 h-8 rounded-full bg-white border border-nav-line items-center justify-center`}>
              <FlutterIcon name="close" size={18} color={SheetColors.dark} />
            </Pressable>
          </View>
          <View style={tw`px-4 pt-[10px]`}>
            <AppText weight="bold" cls="text-[22px] text-center">
              {title}
            </AppText>
          </View>
          <ScrollView
            style={tw`flex-shrink`}
            contentContainerStyle={tw`pl-4 pr-4 pt-2 pb-4`}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </View>
        <Toast config={toastConfig} />
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function SheetLabel({ text, color }: { text: string; color?: string }) {
  return (
    <AppText weight="bold" cls="text-sm" style={color ? { color } : undefined}>
      {text}
    </AppText>
  );
}

export function SheetSectionTitle({ text }: { text: string }) {
  return (
    <AppText weight="bold" cls="text-base text-primary">
      {text}
    </AppText>
  );
}

interface SheetInputProps {
  value: string;
  onChangeText: (v: string) => void;
  hint: string;
  keyboardType?: KeyboardTypeOptions;
  prefix?: ReactNode;
}

export function SheetInput({ value, onChangeText, hint, keyboardType, prefix }: SheetInputProps) {
  return (
    <View style={tw`h-11 px-[14px] bg-white rounded-xl border border-nav-line flex-row items-center`}>
      {prefix ? (
        <>
          {prefix}
          <View style={tw`w-[10px]`} />
        </>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholder={hint}
        placeholderTextColor={SheetColors.hint}
        // Flutter: typed text Onest 14 w500, hint Onest 14 w400
        style={[FLUTTER_INPUT, [tw`flex-1 text-sm text-ink py-0`, { fontFamily: fontFamily(value ? "medium" : "regular") }]]}
      />
    </View>
  );
}

/** [+]  value  [−]  row (52px white square buttons) */
export function SheetStepper({ value, onInc, onDec }: { value: string; onInc: () => void; onDec: () => void }) {
  const btn = (icon: "add" | "remove", onPress: () => void) => (
    <Pressable onPress={onPress} style={tw`w-[52px] h-[52px] items-center justify-center bg-white rounded-lg border border-nav-line`}>
      <FlutterIcon name={icon} size={26} color={SheetColors.dark} />
    </Pressable>
  );
  return (
    <View style={tw`flex-row items-center`}>
      {btn("add", onInc)}
      <View style={tw`w-2`} />
      <View style={tw`flex-1 h-[52px] items-center justify-center bg-white rounded-lg border border-nav-line`}>
        <AppText weight="bold" cls="text-sm">
          {value}
        </AppText>
      </View>
      <View style={tw`w-2`} />
      {btn("remove", onDec)}
    </View>
  );
}
