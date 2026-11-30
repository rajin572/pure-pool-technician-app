import { Image } from "expo-image";
import { useState } from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import tw from "@/lib/tailwind";

interface Props {
  uri: string;
  /** image width (undefined = fill the parent width) */
  width?: number;
  height: number;
  /** Flutter errorBuilder placeholder height (defaults to `height`) */
  errorHeight?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/** Flutter `ClipRRect(child: Image.network(url, fit: BoxFit.cover, errorBuilder: grey box))`. */
export default function NetImage({ uri, width, height, errorHeight, radius = 0, style }: Props) {
  const [failed, setFailed] = useState(false);
  const w = width !== undefined ? { width } : { width: "100%" as const };
  return (
    <View style={[w, { borderRadius: radius, overflow: "hidden" }, style]}>
      {failed ? (
        <View style={[tw`bg-line w-full`, { height: errorHeight ?? height }]} />
      ) : (
        <Image source={{ uri }} style={{ width: "100%", height }} contentFit="cover" onError={() => setFailed(true)} />
      )}
    </View>
  );
}
