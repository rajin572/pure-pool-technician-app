import { useState } from "react";
import { FlatList, LayoutAnimation, Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import tw, { colors } from "@/lib/tailwind";
import SubScreen from "../components/SubScreen";
import { FAQS } from "../data";
import FlutterIcon from "@/components/ui/FlutterIcon";

/** Port of screen/faq_screen.dart + controller/faq_controller.dart */
export default function FaqScreen() {
  // -1 = nothing expanded
  const [expandedIndex, setExpandedIndex] = useState(0);

  const toggle = (index: number) => {
    // AnimatedSize(200ms, easeInOut)
    LayoutAnimation.configureNext({ duration: 200, update: { type: "easeInEaseOut" } });
    setExpandedIndex((cur) => (cur === index ? -1 : index));
  };

  return (
    <SubScreen title="FAQ">
      <FlatList
        data={FAQS}
        keyExtractor={(_, i) => String(i)}
        extraData={expandedIndex}
        contentContainerStyle={tw`px-4 pt-4 pb-6`}
        ItemSeparatorComponent={() => <View style={tw`h-[10px]`} />}
        renderItem={({ item, index }) => {
          const isExpanded = expandedIndex === index;
          return (
            <View style={tw`bg-white rounded-xl border border-line`}>
              <Pressable onPress={() => toggle(index)} style={tw`p-[14px] rounded-xl`}>
                <View style={tw`flex-row items-start`}>
                  <AppText weight="bold" cls="flex-1 text-[13px] leading-[18.2px] text-ink">
                    {item.question}
                  </AppText>
                  <View style={tw`w-2`} />
                  <FlutterIcon name={isExpanded ? "keyboard-arrow-up" : "keyboard-arrow-down"} size={20} color={colors.ink} />
                </View>
                {isExpanded ? (
                  <AppText cls="text-[11px] leading-[15.4px] text-muted mt-2">{item.answer}</AppText>
                ) : null}
              </Pressable>
            </View>
          );
        }}
      />
    </SubScreen>
  );
}
