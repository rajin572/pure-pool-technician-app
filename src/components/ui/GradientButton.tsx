import { ComponentProps, ReactNode } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import tw from "@/lib/tailwind";
import FlutterIcon from "@/components/ui/FlutterIcon";

interface GradientButtonProps {
  text: string;
  onPress: () => void;
  height?: number;
  /** FlutterIcon name, or an element (e.g. an outlined FlutterIcon glyph, white) */
  icon?: ComponentProps<typeof FlutterIcon>["name"] | ReactNode;
  /** icon after the label (16px) instead of before it (20px) */
  iconTrailing?: boolean;
  /** while a request is running: no presses, dimmed */
  disabled?: boolean;
}

const renderIcon = (icon: GradientButtonProps["icon"], size: number, style: object) =>
  typeof icon === "string" ? (
    <FlutterIcon name={icon as ComponentProps<typeof FlutterIcon>["name"]} size={size} color="#FFFFFF" style={style} />
  ) : (
    <View style={style}>{icon}</View>
  );

/** Port of lib/config/gradient_button.dart (technician: radius 14, Onest 16 bold, optional trailing icon) */
export default function GradientButton({ text, onPress, height = 40, icon, iconTrailing = false, disabled = false }: GradientButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [tw`w-full`, { height, opacity: disabled ? 0.6 : pressed ? 0.85 : 1 }]}
    >
      <GradientView cls="flex-1 rounded-[14px] items-center justify-center">
        <View style={tw`flex-row items-center`}>
          {icon && !iconTrailing ? renderIcon(icon, 20, tw`mr-2`) : null}
          <AppText weight="bold" cls="text-white text-base">
            {text}
          </AppText>
          {icon && iconTrailing ? renderIcon(icon, 16, tw`ml-2`) : null}
        </View>
      </GradientView>
    </Pressable>
  );
}
