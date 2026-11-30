import { useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { useFieldCatalog } from "@/api/catalogApi";
import { AppText } from "@/components/ui/AppText";
import GradientButton from "@/components/ui/GradientButton";
import QueryState from "@/components/ui/QueryState";
import { errorMsg } from "@/lib/toast";
import tw from "@/lib/tailwind";
import { useServiceVisit } from "./serviceVisitStore";
import { SheetColors, SheetInput, SheetLabel, SheetSectionTitle, SheetShell, SheetStepper } from "./SheetShell";
import FlutterIcon from "@/components/ui/FlutterIcon";

interface CatalogPart {
  id: string;
  name: string;
  info: string;
  code: string;
}

// Flutter GoogleFonts.robotoMono is not bundled in this app -> platform monospace
const MONO = Platform.select({ ios: "Menlo", default: "monospace" });

/** Parts come from GET /catalog/field (`category` is the info line, `sku` the code). */
function Body({ onClose }: { onClose: () => void }) {
  const { catalog, isLoading, error, refetch } = useFieldCatalog();
  if (!catalog) return <QueryState isLoading={isLoading} error={error} onRetry={refetch} />;
  return (
    <PartPicker
      onClose={onClose}
      parts={catalog.parts.map((p) => ({ id: p._id, name: p.name, info: p.category ?? "", code: p.sku ?? "" }))}
    />
  );
}

function PartPicker({ parts: CATALOG, onClose }: { parts: CatalogPart[]; onClose: () => void }) {
  const controller = useServiceVisit();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [qty, setQty] = useState(1);

  const visible = CATALOG.map((_, i) => i).filter(
    (i) =>
      query === "" ||
      CATALOG[i].name.toLowerCase().includes(query) ||
      CATALOG[i].info.toLowerCase().includes(query) ||
      CATALOG[i].code.toLowerCase().includes(query),
  );

  const submit = () => {
    if (selected === null) {
      errorMsg("Part select korun", "List theke ekta part select korun");
      return;
    }
    const p = CATALOG[selected];
    controller.addPart(p.name, p.info, qty, p.id);
    onClose();
  };

  const partCard = (index: number) => {
    const p = CATALOG[index];
    const isSel = selected === index;
    return (
      <Pressable
        key={`${p.name}-${index}`}
        onPress={() => setSelected(isSel ? null : index)}
        style={[
          tw`w-full p-3 bg-white rounded-lg flex-row items-center`,
          { borderWidth: isSel ? 1.5 : 1, borderColor: isSel ? SheetColors.primary : SheetColors.border },
        ]}
      >
        <View style={tw`flex-1`}>
          <AppText weight="bold" cls="text-lg">
            {p.name}
          </AppText>
          <View style={tw`h-0.5`} />
          {p.info ? (
            <AppText weight="medium" cls="text-base text-muted">
              {p.info}
            </AppText>
          ) : null}
        </View>
        <View style={tw`w-2`} />
        <View style={tw`pt-[6px]`}>
          <AppText cls="text-sm" style={{ fontFamily: MONO, fontWeight: "500" }}>
            {p.code}
          </AppText>
        </View>
      </Pressable>
    );
  };

  return (
    <View>
      <View style={tw`h-2`} />
      <SheetInput
        value={search}
        onChangeText={(v) => {
          setSearch(v);
          setQuery(v.trim().toLowerCase());
        }}
        hint="Search parts catalog"
        prefix={<FlutterIcon name="search" size={20} color={SheetColors.dark} />}
      />
      <View style={tw`h-4`} />
      <SheetSectionTitle text="Common Parts" />
      <View style={tw`h-2`} />
      <View style={tw`w-full p-2 bg-[#F0F1F3] rounded-xl border border-nav-line`}>
        {visible.map((idx, k) => (
          <View key={`${CATALOG[idx].name}-${idx}`}>
            {partCard(idx)}
            {k !== visible.length - 1 ? <View style={tw`h-2`} /> : null}
          </View>
        ))}
        {visible.length === 0 ? (
          <View style={tw`py-4`}>
            <AppText cls="text-sm text-muted">No parts found</AppText>
          </View>
        ) : null}
      </View>
      <View style={tw`h-3`} />
      <SheetLabel text="Quantity Replaced" />
      <View style={tw`h-2`} />
      <SheetStepper value={`${qty} Pcs`} onInc={() => setQty((q) => q + 1)} onDec={() => setQty((q) => (q > 1 ? q - 1 : q))} />
      <View style={tw`h-6`} />
      <GradientButton text="Confirm Part" height={52} onPress={submit} />
    </View>
  );
}

export default function AddPartSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <SheetShell visible={visible} onClose={onClose} title="Add a part">
      <Body onClose={onClose} />
    </SheetShell>
  );
}
