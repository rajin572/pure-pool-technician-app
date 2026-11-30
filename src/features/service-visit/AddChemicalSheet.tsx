import { useRef, useState } from "react";
import { Modal, Pressable, View, useWindowDimensions } from "react-native";
import { AppText } from "@/components/ui/AppText";
import GradientButton from "@/components/ui/GradientButton";
import { errorMsg } from "@/lib/toast";
import tw from "@/lib/tailwind";
import { useServiceVisit } from "./serviceVisitStore";
import { SheetColors, SheetInput, SheetLabel, SheetShell } from "./SheetShell";
import FlutterIcon from "@/components/ui/FlutterIcon";

// label -> backend unit code (CHEMICAL_UNITS): the amount is kept in the unit the technician picked
const UNITS: Record<string, string> = {
  "kg (kilograms)": "kg",
  "g (grams)": "g",
  "L (liters)": "L",
  "mL (milliliters)": "ml",
};
const UNIT_KEYS = Object.keys(UNITS);

const ITEM_H = 48; // Flutter DropdownMenuItem height (kMinInteractiveDimension)

interface Anchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Flutter DropdownButton<String> (isExpanded) with the menu overlaying the field. */
function UnitDropdown({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { height: winH } = useWindowDimensions();
  const ref = useRef<View>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);

  const open = () => ref.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));

  const menuH = UNIT_KEYS.length * ITEM_H + 16; // + kMaterialListPadding (8 top / 8 bottom)
  let top = 0;
  if (anchor) {
    const selIdx = UNIT_KEYS.indexOf(value);
    top = anchor.y + (anchor.height - ITEM_H) / 2 - 8 - selIdx * ITEM_H;
    top = Math.max(8, Math.min(top, winH - menuH - 8));
  }

  return (
    <>
      <Pressable
        ref={ref}
        onPress={open}
        style={tw`h-[52px] px-[14px] bg-white rounded-lg border border-nav-line flex-row items-center`}
      >
        <AppText weight="medium" cls="flex-1 text-sm" numberOfLines={1}>
          {value}
        </AppText>
        <FlutterIcon name="keyboard-arrow-down" size={22} color={SheetColors.dark} />
      </Pressable>
      <Modal transparent animationType="fade" visible={anchor !== null} onRequestClose={() => setAnchor(null)} statusBarTranslucent>
        <Pressable style={tw`flex-1`} onPress={() => setAnchor(null)}>
          {anchor ? (
            <View
              style={[
                tw`absolute bg-white rounded-lg py-2`,
                { left: anchor.x, width: anchor.width, top, boxShadow: "0px 4px 8px rgba(0,0,0,0.2)" },
              ]}
            >
              {UNIT_KEYS.map((u) => (
                <Pressable
                  key={u}
                  onPress={() => {
                    onChange(u);
                    setAnchor(null);
                  }}
                  style={[tw`px-4 justify-center`, { height: ITEM_H }]}
                >
                  <AppText weight="medium" cls="text-sm" numberOfLines={1}>
                    {u}
                  </AppText>
                </Pressable>
              ))}
            </View>
          ) : null}
        </Pressable>
      </Modal>
    </>
  );
}

function Body({ onClose }: { onClose: () => void }) {
  const controller = useServiceVisit();
  const [name, setName] = useState("");
  const [amountText, setAmountText] = useState("");
  const [unit, setUnit] = useState(UNIT_KEYS[0]);

  const submit = () => {
    const n = name.trim();
    const t = amountText.trim();
    const amount = t === "" ? NaN : Number(t); // Dart double.tryParse
    if (n === "" || Number.isNaN(amount) || amount <= 0) {
      errorMsg("Missing info", "Chemical name ar amount din");
      return;
    }
    controller.addCustomChemical(n, Math.round(amount * 100) / 100, UNITS[unit]);
    onClose();
  };

  return (
    <View>
      <View style={tw`h-3`} />
      <SheetLabel text="Chemical Name" />
      <View style={tw`h-2`} />
      <SheetInput value={name} onChangeText={setName} hint="e.g. Copper algaecide, Shock chlorine, A" />
      <View style={tw`h-4`} />
      <View style={tw`flex-row items-start`}>
        <View style={tw`flex-1`}>
          <SheetLabel text="Amount Added" />
          <View style={tw`h-2`} />
          <SheetInput value={amountText} onChangeText={setAmountText} hint="e.g. 1.0" keyboardType="decimal-pad" />
        </View>
        <View style={tw`w-4`} />
        <View style={tw`flex-1`}>
          <SheetLabel text="Unit" />
          <View style={tw`h-2`} />
          <UnitDropdown value={unit} onChange={setUnit} />
        </View>
      </View>
      <View style={tw`h-8`} />
      <GradientButton text="Add to checklist" height={52} onPress={submit} />
    </View>
  );
}

export default function AddChemicalSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <SheetShell visible={visible} onClose={onClose} title="Add Chemical">
      <Body onClose={onClose} />
    </SheetShell>
  );
}
