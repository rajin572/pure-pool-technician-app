import { StyleSheet, Text, TextProps } from "react-native";
import tw from "@/lib/tailwind";

type Weight = "regular" | "medium" | "semibold" | "bold";
type Font = "onest" | "inter" | "barlow";

/** Flutter FontWeight.w400/w500/w600/w700 -> regular/medium/semibold/bold */
const FAMILY: Record<Font, Record<Weight, string>> = {
  onest: {
    regular: "Onest_400Regular",
    medium: "Onest_500Medium",
    semibold: "Onest_600SemiBold",
    bold: "Onest_700Bold",
  },
  inter: {
    regular: "Inter_400Regular",
    medium: "Inter_500Medium",
    semibold: "Inter_600SemiBold",
    bold: "Inter_700Bold",
  },
  barlow: {
    regular: "Barlow_400Regular",
    medium: "Barlow_500Medium",
    semibold: "Barlow_600SemiBold",
    bold: "Barlow_700Bold",
  },
};

/**
 * Flutter (useMaterial3, no custom textTheme): every Text inherits DefaultTextStyle = textTheme.bodyMedium,
 * and GoogleFonts.onest(...) only sets family/size/weight/colour. So unless a screen sets them itself,
 * Flutter text has height 1.43 (line box = 1.43 x fontSize, leading split evenly) and letterSpacing 0.25.
 */
const FLUTTER_HEIGHT = 1.43;
const FLUTTER_LETTER_SPACING = 0.25;

interface AppTextProps extends TextProps {
  weight?: Weight;
  /** GoogleFonts.onest (default) / GoogleFonts.inter / GoogleFonts.barlow */
  font?: Font;
  /** twrnc utility classes, e.g. cls="text-sm text-muted mt-2" */
  cls?: string;
}

/**
 * The only Text component screens should use. Custom fonts need one family per weight
 * on React Native (fontWeight alone does not switch weights), so we map it here.
 */
export function AppText({ weight = "regular", font = "onest", cls = "", style, ...props }: AppTextProps) {
  const base = tw`text-ink ${cls}`;
  // twrnc's named sizes (text-sm, text-base ...) add Tailwind line-heights; use Flutter's instead,
  // unless the screen asked for its own (leading-* / tracking-* classes or style.lineHeight / letterSpacing).
  const flat = StyleSheet.flatten(style);
  const fontSize = (flat?.fontSize as number | undefined) ?? (base.fontSize as number | undefined) ?? 14;
  const explicit = /(^|\s)leading-/.test(cls) || flat?.lineHeight != null;
  // Flutter lays each line out on whole pixels (measured: 13px -> 19, 11px -> 16, 28px -> 40, 32px -> 46)
  const lineHeight = explicit ? undefined : Math.round(fontSize * FLUTTER_HEIGHT);
  // explicit line height from style or a leading-* class (Flutter `height:`), rounded below like Flutter does
  const explicitLh = flat?.lineHeight ?? (explicit ? base.lineHeight : undefined);
  const hasTracking = /(^|\s)tracking-/.test(cls) || flat?.letterSpacing != null;
  return (
    <Text
      {...props}
      style={[
        hasTracking ? null : { letterSpacing: FLUTTER_LETTER_SPACING },
        base,
        { fontFamily: FAMILY[font][weight] },
        lineHeight != null ? { lineHeight } : null,
        style,
        // explicit Flutter `height:` values land on whole pixels too (12 x 1.4 = 16.8 -> 17)
        typeof explicitLh === "number" ? { lineHeight: Math.round(explicitLh) } : null,
      ]}
    />
  );
}

export function fontFamily(weight: Weight = "regular", font: Font = "onest") {
  return FAMILY[font][weight];
}
