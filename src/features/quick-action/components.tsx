import { ReactNode } from "react";
import { Modal, Pressable, TextInput, useWindowDimensions, View } from "react-native";
import { AppText, fontFamily } from "@/components/ui/AppText";
import GradientButton from "@/components/ui/GradientButton";
import tw from "@/lib/tailwind";
import { FLUTTER_INPUT } from "@/lib/flutterText";
import { IconSpec } from "./data";
import FlutterIcon from "@/components/ui/FlutterIcon";

export function SpecIcon({ icon, size, color }: { icon: IconSpec; size: number; color: string }) {
  return <FlutterIcon name={icon.name} size={size} color={color} />;
}

/** `_label` of request_quote_screen / emergency_screen: Onest 15 w600, bottom padding 6 */
export function FieldLabel({ text }: { text: string }) {
  return (
    <View style={tw`pb-[6px]`}>
      <AppText weight="semibold" cls="text-[15px] text-ink">
        {text}
      </AppText>
    </View>
  );
}

/** `_searchField`: h52, white, radius 10, search icon 22 */
export function SearchField({
  value,
  onChange,
  onFocus,
  hint,
  inputSize,
  hintSize,
  gap,
}: {
  value: string;
  onChange: (v: string) => void;
  onFocus?: () => void;
  hint: string;
  /** typed text font size (Flutter style) */
  inputSize: number;
  /** hint font size (Flutter hintStyle) */
  hintSize: number;
  gap: number;
}) {
  return (
    <View style={tw`h-[52px] px-3 bg-white rounded-[10px] border border-line flex-row items-center`}>
      <FlutterIcon name="search" size={22} color="#9CA3AF" />
      <TextInput
        value={value}
        onChangeText={onChange}
        onFocus={onFocus}
        placeholder={hint}
        placeholderTextColor="#9CA3AF"
        style={[FLUTTER_INPUT, [
          tw`flex-1 py-0 text-ink`,
          {
            marginLeft: gap,
            fontSize: value ? inputSize : hintSize,
            fontFamily: fontFamily(value ? "semibold" : "regular"),
          },
        ]]}
      />
    </View>
  );
}

/** Two-column grid with 10px spacing and childAspectRatio 1.1 (GridView.count in a 16px padded body). */
export function PhotoGrid({ children }: { children: ReactNode[] }) {
  const { width } = useWindowDimensions();
  const tileW = (width - 32 - 10) / 2;
  const tileH = tileW / 1.1;
  const rows: ReactNode[][] = [];
  for (let i = 0; i < children.length; i += 2) rows.push(children.slice(i, i + 2));
  return (
    <View>
      {rows.map((row, r) => (
        <View key={r} style={[tw`flex-row`, r > 0 && tw`mt-[10px]`]}>
          {[0, 1].map((c) => (
            <View key={c} style={[{ width: tileW, height: tileH }, c === 1 && tw`ml-[10px]`]}>
              {row[c] ?? null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export function AddPhotoTile({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={tw`flex-1 bg-white rounded-[10px] border border-line items-center justify-center`}>
      <FlutterIcon name="add" size={24} color="#9CA3AF" />
    </Pressable>
  );
}

export interface PickerOption {
  title: string;
  icon?: IconSpec;
  onPress: () => void;
}

/**
 * Get.bottomSheet(Container(padding v16, white, top radius 20, Column[ListTile...])).
 * ListTile: min height 56, horizontal padding 16, leading box 40 + 16 gap.
 */
export function OptionSheet({
  visible,
  onClose,
  options,
  titleStyle,
}: {
  visible: boolean;
  onClose: () => void;
  options: PickerOption[];
  titleStyle: "default" | "onest14";
}) {
  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose} statusBarTranslucent>
      <View style={tw`flex-1 justify-end bg-black/54`}>
        <Pressable style={tw`absolute top-0 left-0 right-0 bottom-0`} onPress={onClose} />
        <View style={tw`py-4 bg-white rounded-t-[20px]`}>
          {options.map((o) => (
            <Pressable
              key={o.title}
              onPress={o.onPress}
              style={({ pressed }) => [tw`min-h-[56px] px-4 flex-row items-center`, pressed && tw`bg-black/5`]}
            >
              {o.icon ? (
                <View style={tw`w-10 mr-4`}>
                  <SpecIcon icon={o.icon} size={24} color="#4C444C" />
                </View>
              ) : null}
              {titleStyle === "onest14" ? (
                <AppText weight="semibold" cls="text-sm" style={{ color: "#1F1A1F" }}>
                  {o.title}
                </AppText>
              ) : (
                // Material ListTile default title (bodyLarge: 16 / w400, system font)
                <AppText cls="text-base" style={{ fontFamily: undefined, color: "#1F1A1F" }}>
                  {o.title}
                </AppText>
              )}
            </Pressable>
          ))}
        </View>
      </View>
    </Modal>
  );
}

/**
 * quote_sent_dialog.dart / emergency_submitted_dialog.dart: Dialog (white, inset 16, radius 12),
 * padding 16/20/16/20, green check circle, title, message, gradient "Done" button (h52).
 */
export function ResultDialog({
  visible,
  title,
  message,
  onDone,
}: {
  visible: boolean;
  title: string;
  message: string;
  onDone: () => void;
}) {
  return (
    <Modal transparent animationType="fade" visible={visible} statusBarTranslucent onRequestClose={() => {}}>
      <View style={tw`flex-1 items-center justify-center px-4 bg-black/54`}>
        <View
          style={[
            tw`w-full max-w-[560px] bg-white rounded-xl`
          ]}
        >
          <View style={tw`px-4 py-5 items-center`}>
            <View style={tw`w-10 h-10 rounded-full bg-[#D9F5E5] items-center justify-center`}>
              <FlutterIcon name="check" size={22} color="#23C56C" />
            </View>
            <View style={tw`h-4`} />
            <AppText weight="bold" cls="text-[22px] text-ink text-center">
              {title}
            </AppText>
            <View style={tw`h-[6px]`} />
            <AppText weight="medium" cls="text-sm text-muted text-center" style={{ lineHeight: 19.6 }}>
              {message}
            </AppText>
            <View style={tw`h-7`} />
            <GradientButton text="Done" height={52} onPress={onDone} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
