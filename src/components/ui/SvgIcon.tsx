import { Image } from "expo-image";
import { StyleProp, ImageStyle } from "react-native";

interface SvgIconProps {
  source: number;
  width?: number;
  height?: number;
  size?: number;
  /** Flutter `colorFilter: ColorFilter.mode(color, BlendMode.srcIn)` */
  tintColor?: string;
  style?: StyleProp<ImageStyle>;
}

/** Flutter `SvgPicture.asset(...)` */
export default function SvgIcon({ source, width, height, size, tintColor, style }: SvgIconProps) {
  const w = width ?? size ?? 24;
  const h = height ?? size ?? 24;
  return <Image source={source} style={[{ width: w, height: h }, style]} contentFit="contain" tintColor={tintColor} />;
}
