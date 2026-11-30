import { ReactNode } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "@/components/ui/ScreenHeader";
import tw from "@/lib/tailwind";

/**
 * Shared shell of the profile sub-screens:
 * Scaffold(F9FAFB) > SafeArea > Column[ Padding(16,12,16,0) ScreenHeader, ...children ]
 */
export default function SubScreen({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`px-4 pt-3`}>
        <ScreenHeader title={title} />
      </View>
      {children}
    </SafeAreaView>
  );
}
