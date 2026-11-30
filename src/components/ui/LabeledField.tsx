import { ComponentProps, ReactNode } from "react";
import { KeyboardTypeOptions, TextInput, View } from "react-native";
import { AppText, fontFamily } from "@/components/ui/AppText";
import tw, { colors } from "@/lib/tailwind";
import { FLUTTER_INPUT } from "@/lib/flutterText";
import FlutterIcon from "@/components/ui/FlutterIcon";

interface LabeledFieldProps {
  label: string;
  value: string;
  onChangeText?: (v: string) => void;
  /** FlutterIcon name, or any element (e.g. an outlined FlutterIcon glyph) */
  icon: ComponentProps<typeof FlutterIcon>["name"] | ReactNode;
  iconColor?: string;
  hint?: string;
  obscureText?: boolean;
  readOnly?: boolean;
  suffix?: ReactNode;
  keyboardType?: KeyboardTypeOptions;
}

/** Port of lib/config/labeled_field.dart */
export default function LabeledField({
  label,
  value,
  onChangeText,
  icon,
  iconColor = colors.ink,
  hint,
  obscureText = false,
  readOnly = false,
  suffix,
  keyboardType,
}: LabeledFieldProps) {
  return (
    <View>
      <AppText weight="semibold" cls="text-sm text-ink">
        {label}
      </AppText>
      <View style={tw`h-12 mt-1.5 px-3 bg-white rounded-xl border border-line flex-row items-center`}>
        {typeof icon === "string" ? (
          <FlutterIcon name={icon as ComponentProps<typeof FlutterIcon>["name"]} size={20} color={iconColor} />
        ) : (
          icon
        )}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          editable={!readOnly}
          secureTextEntry={obscureText}
          keyboardType={keyboardType}
          placeholder={hint}
          placeholderTextColor={colors.placeholder}
          // Flutter: typed text Onest 13 w600, hint Onest 14 w400
          style={[FLUTTER_INPUT, [
            tw`flex-1 ml-3 text-ink py-0 ${value ? "text-[13px]" : "text-sm"}`,
            { fontFamily: fontFamily(value ? "semibold" : "regular") },
          ]]}
        />
        {suffix}
      </View>
    </View>
  );
}
