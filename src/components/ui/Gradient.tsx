import MaskedView from "@react-native-masked-view/masked-view";
import { LinearGradient, LinearGradientProps } from "expo-linear-gradient";
import { ReactNode } from "react";
import { Platform, StyleProp, TextProps, ViewStyle } from "react-native";
import { AppText } from "@/components/ui/AppText";
import tw, { brandGradient } from "@/lib/tailwind";

type GradientViewProps = Omit<LinearGradientProps, "colors"> & {
  /** defaults to the brand gradient [#21B8E0, #1668D6] */
  colors?: LinearGradientProps["colors"];
  /** "horizontal" = Flutter default (centerLeft -> centerRight), "vertical" = topCenter -> bottomCenter */
  direction?: "horizontal" | "vertical";
  cls?: string;
  style?: StyleProp<ViewStyle>;
};

/** Flutter `BoxDecoration(gradient: LinearGradient(...))` */
export function GradientView({ colors = brandGradient, direction = "horizontal", cls = "", style, ...rest }: GradientViewProps) {
  const dir =
    direction === "vertical" ? { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } } : { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } };
  return <LinearGradient colors={colors} {...dir} {...rest} style={[tw`${cls}`, style]} />;
}

type GradientTextProps = TextProps & {
  children: ReactNode;
  weight?: "regular" | "medium" | "semibold" | "bold";
  font?: "onest" | "inter" | "barlow";
  cls?: string;
  colors?: LinearGradientProps["colors"];
};

/** Flutter `ShaderMask(shaderCallback: LinearGradient(...).createShader)` over a Text. */
export function GradientText({ children, colors = brandGradient, ...textProps }: GradientTextProps) {
  if (Platform.OS === "web") {
    // MaskedView has no web implementation - use CSS background-clip so web previews match native
    const webStyle = {
      backgroundImage: `linear-gradient(90deg, ${colors.join(", ")})`,
      WebkitBackgroundClip: "text",
      backgroundClip: "text",
      color: "transparent",
    } as unknown as TextProps["style"];
    return (
      <AppText {...textProps} style={[textProps.style, webStyle]}>
        {children}
      </AppText>
    );
  }
  return (
    <MaskedView maskElement={<AppText {...textProps}>{children}</AppText>}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }}>
        <AppText {...textProps} style={[textProps.style, { opacity: 0 }]}>
          {children}
        </AppText>
      </LinearGradient>
    </MaskedView>
  );
}
