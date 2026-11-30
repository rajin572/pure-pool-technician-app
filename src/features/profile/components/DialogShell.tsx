import { ReactNode } from "react";
import { Modal, Pressable, View } from "react-native";
import tw from "@/lib/tailwind";

interface Props {
  visible: boolean;
  /** barrier tap / Android back */
  onDismiss: () => void;
  /** Flutter barrierDismissible (default true) */
  barrierDismissible?: boolean;
  children: ReactNode;
}

/** Flutter Dialog (white, insetPadding horizontal 24, radius 20) over a black54 barrier. M3 dialogs have no shadow (shadowColor transparent). */
export default function DialogShell({ visible, onDismiss, barrierDismissible = true, children }: Props) {
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onDismiss} statusBarTranslucent>
      <View style={tw`flex-1 items-center justify-center px-6 bg-black/54`}>
        <Pressable style={tw`absolute top-0 left-0 right-0 bottom-0`} onPress={barrierDismissible ? onDismiss : undefined} />
        <View
          style={[
            tw`w-full max-w-[560px] bg-white rounded-[20px]`
          ]}
        >
          {children}
        </View>
      </View>
    </Modal>
  );
}
