import { Fragment } from "react";
import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { go } from "@/features/profile/nav";
import tw from "@/lib/tailwind";
import { SpecIcon } from "./components";
import { QUICK_ACTIONS, QuickActionItem } from "./data";
import FlutterIcon from "@/components/ui/FlutterIcon";

/**
 * Port of feature/quick_action/widgets/quick_action_sheet.dart + QuickActionController
 * (Get.bottomSheet, isScrollControlled, black54 barrier).
 */
export default function QuickActionSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();

  const onSelect = (action: QuickActionItem) => {
    onClose(); // close the bottom sheet
    if (action.id === "request_quote") go("/request-quote");
    else go("/report-incident");
  };

  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose} statusBarTranslucent>
      <View style={tw`flex-1 justify-end bg-black/54`}>
        <Pressable style={tw`absolute top-0 left-0 right-0 bottom-0`} onPress={onClose} />
        <View style={[tw`px-4 pt-0 bg-white rounded-t-[28px]`, { paddingBottom: insets.bottom + 48 }]}>
          {/* Drag handle */}
          <View style={tw`w-full h-4 items-center justify-center`}>
            <View style={tw`w-10 h-[5px] rounded-full bg-line-strong`} />
          </View>
          {/* Close button: Flutter Stack Positioned(right 0, top 16), lifted out of the 16px box so it receives taps */}
          <Pressable
            onPress={onClose}
            hitSlop={6}
            style={tw`absolute right-4 top-4 w-8 h-8 rounded-full border border-[#E2E2E2] items-center justify-center`}
          >
            <FlutterIcon name="close" size={18} color="#1B1C1C" />
          </Pressable>
          <View style={tw`h-12`} />
          {QUICK_ACTIONS.map((action, i) => (
            <Fragment key={action.id}>
              <Pressable
                onPress={() => onSelect(action)}
                style={({ pressed }) => [
                  tw`p-3 rounded-2xl border flex-row items-center`,
                  { backgroundColor: action.bgColor, borderColor: action.borderColor, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <View style={[tw`w-10 h-10 rounded-lg items-center justify-center`, { backgroundColor: action.color }]}>
                  <SpecIcon icon={action.icon} size={20} color="#FFFFFF" />
                </View>
                <View style={tw`w-[10px]`} />
                <View style={tw`flex-1`}>
                  <AppText weight="bold" cls="text-base" style={{ color: action.color }}>
                    {action.title}
                  </AppText>
                  <AppText cls="text-xs mt-0.5" style={{ color: action.color }}>
                    {action.subtitle}
                  </AppText>
                </View>
              </Pressable>
              {i !== QUICK_ACTIONS.length - 1 ? <View style={tw`h-[14px]`} /> : null}
            </Fragment>
          ))}
        </View>
      </View>
    </Modal>
  );
}
