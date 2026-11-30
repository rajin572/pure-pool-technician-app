import { router } from "expo-router";
import { Modal, View } from "react-native";
import type { ReportFlag } from "@/api/types";
import { AppText } from "@/components/ui/AppText";
import GradientButton from "@/components/ui/GradientButton";
import tw from "@/lib/tailwind";
import FlutterIcon from "@/components/ui/FlutterIcon";

/**
 * Port of feature/service_visit/widgets/service_submitted_dialog.dart (barrierDismissible: false).
 * `flags` are what the backend raised on the report (owner decision D-11 item 6: shown here); nothing extra is drawn when there are none.
 */
export default function ServiceSubmittedDialog({ visible, flags = [] }: { visible: boolean; flags?: ReportFlag[] }) {
  // Flutter Get.until(NAVIGATIONBAR): pop Dialog + ServiceVisit + ServiceDetails back to the tabs.
  const done = () => {
    // dismissTo keeps the existing tabs screen (and its selected tab), like Get.until
    router.dismissTo("/(tabs)");
  };

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={() => {}} statusBarTranslucent>
      <View style={tw`flex-1 items-center justify-center px-4 bg-black/54`}>
        <View
          // M3 Dialog: no shadow (shadowColor transparent)
          style={tw`w-full max-w-[560px] bg-white rounded-xl pt-5 pb-5 px-4 items-stretch`}
        >
          <View style={tw`items-center`}>
            <View style={tw`w-10 h-10 rounded-full bg-[#D9F5E5] items-center justify-center`}>
              <FlutterIcon name="check" size={24} color="#22C55E" />
            </View>
          </View>
          <View style={tw`h-[18px]`} />
          <AppText weight="bold" cls="text-xl text-center">
            Service Submitted for Review
          </AppText>
          <View style={tw`h-[6px]`} />
          <AppText weight="medium" cls="text-sm text-muted text-center leading-[19.6px]">
            The completed service details have been sent to the Back Office for review.
          </AppText>
          {flags.length > 0 ? (
            <>
              <View style={tw`h-4`} />
              <View style={tw`p-3 rounded-lg bg-[#FCEFE0]`}>
                <AppText weight="bold" cls="text-[13px] text-warning">
                  Flagged for review
                </AppText>
                {flags.map((f, i) => (
                  <AppText key={`${f.code}-${i}`} weight="medium" cls="text-[13px] text-body mt-1">
                    {f.message}
                  </AppText>
                ))}
              </View>
            </>
          ) : null}
          <View style={tw`h-6`} />
          <GradientButton text="Done" height={52} onPress={done} />
        </View>
      </View>
    </Modal>
  );
}
