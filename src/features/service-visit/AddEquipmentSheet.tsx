import { useState } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import { useFieldCatalog } from "@/api/catalogApi";
import { useAddEquipmentMutation, useReplaceEquipmentMutation } from "@/api/poolsApi";
import { AppText } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import GradientButton from "@/components/ui/GradientButton";
import QueryState from "@/components/ui/QueryState";
import { getErrorMessage } from "@/lib/errors";
import { errorMsg, successMsg } from "@/lib/toast";
import tw from "@/lib/tailwind";
import { useServiceVisit } from "./serviceVisitStore";
import { SheetColors, SheetInput, SheetLabel, SheetSectionTitle, SheetShell, SheetStepper } from "./SheetShell";
import FlutterIcon from "@/components/ui/FlutterIcon";

const GAP = 8;

interface ChipProps {
  text: string;
  width: number;
  selected: boolean;
  filled: boolean;
  onPress: () => void;
}

/** filled=true -> selected chip gradient blue (Common Parts); filled=false -> selected chip light-blue + blue border (Brand) */
function Chip({ text, width, selected, filled, onPress }: ChipProps) {
  const gradientSelected = selected && filled;
  const softSelected = selected && !filled;
  const label = (
    <AppText weight="bold" cls="text-sm" style={{ color: gradientSelected ? "#FFFFFF" : softSelected ? SheetColors.primary : SheetColors.dark }}>
      {text}
    </AppText>
  );
  return (
    <Pressable onPress={onPress} style={{ width }}>
      <View
        style={[
          tw`h-[52px] rounded-lg border overflow-hidden`,
          {
            borderColor: softSelected ? SheetColors.primary : SheetColors.border,
            backgroundColor: gradientSelected ? undefined : softSelected ? SheetColors.lightBlue : "#FFFFFF",
            boxShadow: gradientSelected ? undefined : "0px 2px 4px rgba(0,0,0,0.05)",
          },
        ]}
      >
        {gradientSelected ? (
          <GradientView direction="vertical" cls="flex-1 items-center justify-center">
            {label}
          </GradientView>
        ) : (
          <View style={tw`flex-1 items-center justify-center`}>{label}</View>
        )}
      </View>
    </Pressable>
  );
}

/** 3-column chip grid. */
function ChipGrid({ items, selectedIndex, onTap, filled }: { items: string[]; selectedIndex: number; onTap: (i: number) => void; filled: boolean }) {
  const { width: winW } = useWindowDimensions();
  // sheet is full-width with 16px side padding
  const w = (winW - 32 - GAP * 2) / 3;
  return (
    <View style={[tw`flex-row flex-wrap`, { gap: GAP }]}>
      {items.map((it, i) => (
        <Chip key={it} text={it} width={w} selected={i === selectedIndex} filled={filled} onPress={() => onTap(i)} />
      ))}
    </View>
  );
}

/** Types and brands come from GET /catalog/field (equipmentTypes / equipmentBrands). */
function Body({ onClose, replacingId }: { onClose: () => void; replacingId: string | null }) {
  const { catalog, isLoading, error, refetch } = useFieldCatalog();
  if (!catalog) return <QueryState isLoading={isLoading} error={error} onRetry={refetch} />;
  return (
    <EquipmentForm
      onClose={onClose}
      replacingId={replacingId}
      types={catalog.equipmentTypes.map((t) => t.name)}
      brands={catalog.equipmentBrands.map((b) => b.name)}
    />
  );
}

/**
 * Add: `POST /equipment` (the backend accepts it only while the visit is IN_PROGRESS, else 403 "Active visit required").
 * Replace (`replacingId`): the same sheet, started from the equipment row's "Replace" button, with the old unit's type and
 * brand selected; it sends `POST /equipment/:id/replace`, which retires the old unit and registers the new one.
 */
function EquipmentForm({
  types: TYPES,
  brands: BRANDS,
  replacingId,
  onClose,
}: {
  types: string[];
  brands: string[];
  replacingId: string | null;
  onClose: () => void;
}) {
  const controller = useServiceVisit();
  const old = replacingId ? controller.visit.equipment.find((e) => e._id === replacingId) : undefined;
  const [model, setModel] = useState("");
  const [barcode, setBarcode] = useState("");
  const [type, setType] = useState(Math.max(0, TYPES.indexOf(old?.type ?? "")));
  const [brand, setBrand] = useState(Math.max(0, BRANDS.indexOf(old?.brand ?? "")));
  const [warranty, setWarranty] = useState(3);
  const [addEquipment, { isLoading: adding }] = useAddEquipmentMutation();
  const [replaceEquipment, { isLoading: replacing }] = useReplaceEquipmentMutation();
  const busy = adding || replacing;

  const scan = () => {
    // TODO: barcode scanner integrate korle ekhane result ke
    // barcode field e boshabe
  };

  const submit = async () => {
    if (busy) return;
    const m = model.trim();
    if (m === "") {
      errorMsg("Model missing", "Enter the model name or number.");
      return;
    }
    const { poolId } = controller.visit;
    if (!poolId || !TYPES[type]) {
      errorMsg("Equipment", "Choose an equipment type first.");
      return;
    }
    const unit = {
      type: TYPES[type],
      ...(BRANDS[brand] ? { brand: BRANDS[brand] } : {}),
      model: m,
      ...(barcode.trim() ? { serialNumber: barcode.trim() } : {}),
      warrantyYears: warranty,
    };
    const res = replacingId
      ? await replaceEquipment({ id: replacingId, body: unit })
      : await addEquipment({ poolId, ...unit });
    if ("error" in res) {
      errorMsg(replacingId ? "Could not replace the equipment" : "Could not add the equipment", getErrorMessage(res.error));
      return;
    }
    // the live call also goes into the visit report (equipmentChanges[])
    if (replacingId) {
      const created = (res.data.data as { replacement?: { _id: string } }).replacement;
      controller.recordEquipmentChange({ action: "REPLACED", replacedEquipmentId: replacingId, equipmentId: created?._id, ...unit });
    } else {
      controller.recordEquipmentChange({ action: "ADDED", equipmentId: (res.data.data as { _id?: string })._id, ...unit });
    }
    successMsg(replacingId ? "Equipment replaced" : "Equipment added");
    onClose();
  };

  return (
    <View>
      <View style={tw`h-1`} />
      <SheetSectionTitle text="Common Parts" />
      <View style={tw`h-[10px]`} />
      <ChipGrid items={TYPES} selectedIndex={type} onTap={setType} filled />
      <View style={tw`h-[18px]`} />
      <SheetSectionTitle text="Brand" />
      <View style={tw`h-[10px]`} />
      <ChipGrid items={BRANDS} selectedIndex={brand} onTap={setBrand} filled={false} />
      <View style={tw`h-4`} />
      <SheetLabel text="Model Name/Number" />
      <View style={tw`h-2`} />
      <SheetInput value={model} onChangeText={setModel} hint="e.g. Victoria Plus Silent 1.5HP" />
      <View style={tw`h-4`} />
      <View style={tw`flex-row items-center justify-between`}>
        <SheetLabel text="Barcode Number" />
        <Pressable onPress={scan} style={tw`flex-row items-center`}>
          <FlutterIcon name="photo_camera_outlined" size={20} color={SheetColors.primary} />
          <View style={tw`w-[6px]`} />
          <AppText weight="bold" cls="text-sm text-primary">
            SCAN
          </AppText>
        </Pressable>
      </View>
      <View style={tw`h-2`} />
      <SheetInput value={barcode} onChangeText={setBarcode} hint="e.g. AP-VPS-2026-99120" />
      <View style={tw`h-4`} />
      <SheetLabel text="Warranty Period" />
      <View style={tw`h-2`} />
      <SheetStepper
        value={`${warranty} ${warranty === 1 ? "Year" : "Years"}`}
        onInc={() => setWarranty((w) => w + 1)}
        onDec={() => setWarranty((w) => (w > 1 ? w - 1 : w))}
      />
      <View style={tw`h-6`} />
      <GradientButton text="Continue to after photos" height={52} onPress={submit} disabled={busy} />
    </View>
  );
}

export default function AddEquipmentSheet({
  visible,
  onClose,
  replacingId,
}: {
  visible: boolean;
  onClose: () => void;
  /** equipment `_id` to replace; null = add a new unit */
  replacingId: string | null;
}) {
  return (
    <SheetShell visible={visible} onClose={onClose} title={replacingId ? "Replace Equipment" : "Add New Equipment"}>
      <Body onClose={onClose} replacingId={replacingId} />
    </SheetShell>
  );
}
