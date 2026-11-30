import { FlatList, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import tw from "@/lib/tailwind";
import { LegalSection } from "../types";
import SubScreen from "./SubScreen";

/** Port of widgets/legal_scaffold.dart */
export default function LegalScaffold({ title, sections }: { title: string; sections: LegalSection[] }) {
  return (
    <SubScreen title={title}>
      <FlatList
        data={sections}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={tw`px-4 pt-4 pb-6`}
        ItemSeparatorComponent={() => <View style={tw`h-4`} />}
        renderItem={({ item }) => (
          <View>
            <AppText weight="bold" cls="text-sm text-ink">
              {item.title}
            </AppText>
            <AppText cls="text-[11px] leading-[16.5px] text-muted mt-2">{item.body}</AppText>
          </View>
        )}
      />
    </SubScreen>
  );
}
