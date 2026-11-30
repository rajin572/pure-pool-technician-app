import { StyleProp, Text, TextStyle } from "react-native";
import { FLUTTER_ICON_CODEPOINTS } from "@/components/ui/flutterIconCodepoints";

interface FlutterIconProps {
  /** Flutter `Icons.<name>` (e.g. "chevron_left", "visibility_off_outlined"); hyphens are accepted too ("chevron-left"). */
  name: string;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}

/**
 * Flutter `Icon(Icons.x, size, color)`: renders the glyph from Flutter's own MaterialIcons font
 * (assets/fonts/FlutterMaterialIcons.otf, copied from the Flutter SDK), so every icon - including the *_outlined
 * variants @expo/vector-icons does not ship - is the exact Flutter glyph.
 */
export default function FlutterIcon({ name, size = 24, color = "#000000", style }: FlutterIconProps) {
  const key = name.replace(/-/g, "_");
  const cp = FLUTTER_ICON_CODEPOINTS[key];
  if (cp == null) {
    if (__DEV__) console.warn(`FlutterIcon: "${name}" is not in flutterIconCodepoints.ts - regenerate it`);
    return null;
  }
  return (
    <Text
      allowFontScaling={false}
      selectable={false}
      style={[
        { fontFamily: "FlutterMaterialIcons", fontSize: size, lineHeight: size, width: size, height: size, color, textAlign: "center" },
        style,
      ]}
    >
      {String.fromCodePoint(cp)}
    </Text>
  );
}
