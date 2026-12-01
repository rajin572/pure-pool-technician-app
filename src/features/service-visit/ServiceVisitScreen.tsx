import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, LayoutChangeEvent, Pressable, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFieldCatalog } from "@/api/catalogApi";
import type { FieldCatalog } from "@/api/types";
import { AppText, fontFamily } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import GradientButton from "@/components/ui/GradientButton";
import QueryState from "@/components/ui/QueryState";
import { go } from "@/features/profile/nav";
import { assetUrl } from "@/lib/asset";
import tw from "@/lib/tailwind";
import { FLUTTER_INPUT_ML } from "@/lib/flutterText";
import AddChemicalSheet from "./AddChemicalSheet";
import AddEquipmentSheet from "./AddEquipmentSheet";
import AddPartSheet from "./AddPartSheet";
import ServiceSubmittedDialog from "./ServiceSubmittedDialog";
import { ATTENTION_STATUSES, READING_KEYS, ReadingKey, ServiceVisitContext, ServiceVisitController, TOTAL_STEPS, chemicalStep, readingState, useServiceVisitController } from "./serviceVisitStore";
import { VisitContext, useVisitContext } from "./useVisitContext";
import FlutterIcon from "@/components/ui/FlutterIcon";

const DARK = "#1B1C1C";
const PRIMARY = "#1668D6";
const GREEN = "#22C55E";
const ORANGE = "#EF9A3C";

const STEP_TITLES = ["Confirm Pool", "Before Photos", "Water Readings", "Work Done", "After Photos", "Notes", "Review & Complete"];

type C = { c: ServiceVisitController };

// ─── small shared pieces ───────────────────────────────────────

const Gap = ({ h }: { h: number }) => <View style={{ height: h }} />;

/** `_label` : blue 16 bold, bottom padding 8 */
const SectionLabel = ({ text }: { text: string }) => (
  <View style={tw`pb-2`}>
    <AppText weight="bold" cls="text-base text-primary">
      {text}
    </AppText>
  </View>
);

/** `_subtitle` */
const Subtitle = ({ text }: { text: string }) => (
  <AppText weight="medium" cls="text-base text-muted">
    {text}
  </AppText>
);

/** `_cardDeco()` : white, radius 12, 1px border #E5E8EA */
const cardCls = "bg-white rounded-xl border border-nav-line";

/** Custom checkbox (20px, radius 4, blue filled when checked) */
function CheckBox({ checked }: { checked: boolean }) {
  return (
    <View
      style={[
        tw`w-5 h-5 rounded border-[1.5px] items-center justify-center`,
        checked ? tw`bg-primary border-primary` : tw`bg-white border-line-strong`,
      ]}
    >
      {checked ? <FlutterIcon name="check" size={14} color="#FFFFFF" /> : null}
    </View>
  );
}

/** Dashed rounded-rect border (Flutter _DashedRRectPainter; RN draws it with borderStyle dashed) */
function Dashed({ color, radius = 8, children, bg }: { color: string; radius?: number; children: ReactNode; bg: string }) {
  return (
    <View style={{ borderWidth: 1, borderStyle: "dashed", borderColor: color, borderRadius: radius, backgroundColor: bg }}>{children}</View>
  );
}

/** Outlined full-width button (+ Add another part / + Add equipment) */
function OutlinedAddButton({ text, onPress }: { text: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={tw`w-full h-[46px] bg-white rounded-xl border-[1.5px] border-primary flex-row items-center justify-center`}>
      <FlutterIcon name="add" size={24} color={PRIMARY} />
      <View style={tw`w-[6px]`} />
      <AppText weight="bold" cls="text-[15px] text-primary">
        {text}
      </AppText>
    </Pressable>
  );
}

// ─── Range bar (grey track + green optimal zone + marker) ───────
function RangeBar({ min, max, optimalMin, optimalMax, value }: { min: number; max: number; optimalMin: number; optimalMax: number; value: number }) {
  const [w, setW] = useState(0);
  const span = max - min;
  const f = (v: number) => Math.min(1, Math.max(0, (v - min) / span));
  // below the optimal range -> orange marker, otherwise dark
  const markerColor = value < optimalMin ? ORANGE : DARK;
  const markerWidth = 3;

  return (
    <View style={tw`h-[22px]`} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
      <View style={tw`absolute left-0 right-0 top-1 h-[14px] rounded-[32px] bg-line`} />
      <View
        style={[
          tw`absolute top-1 h-[14px] rounded-sm bg-success`,
          { left: f(optimalMin) * w, width: (f(optimalMax) - f(optimalMin)) * w },
        ]}
      />
      <View
        style={[
          tw`absolute top-0 h-[22px]`,
          {
            left: f(value) * w - markerWidth / 2,
            width: markerWidth,
            borderRadius: 1,
            backgroundColor: markerColor,
            boxShadow: "0px 2px 2px rgba(0,0,0,0.25), 0px 2px 3px rgba(0,0,0,0.25)",
          },
        ]}
      />
    </View>
  );
}

const fmt = (v: number) => (v === Math.round(v) ? String(Math.trunc(v)) : String(v));

function StepperButton({ icon, onPress, white = false, size = 48, iconSize = 28 }: { icon: "add" | "remove"; onPress: () => void; white?: boolean; size?: number; iconSize?: number }) {
  return (
    <Pressable
      onPress={onPress}
      style={[tw`items-center justify-center rounded-lg border border-nav-line ${white ? "bg-white" : "bg-nav-line"}`, { width: size, height: size }]}
    >
      <FlutterIcon name={icon} size={iconSize} color={DARK} />
    </Pressable>
  );
}

interface ReadingProps {
  label: string;
  last?: string;
  unit?: string;
  value: string;
  valueColor?: string;
  statusText: string;
  statusColor: string;
  min: number;
  max: number;
  optimalMin: number;
  optimalMax: number;
  current: number;
  rangeLabel: string;
  onInc: () => void;
  onDec: () => void;
  warning?: string;
}

function ReadingSection(p: ReadingProps) {
  return (
    <View style={tw`p-3`}>
      <View style={tw`flex-row items-center justify-between`}>
        <AppText weight="bold" cls="text-base text-body">
          {p.label}
        </AppText>
        {p.last ? (
          <AppText weight="medium" cls="text-sm text-body">
            {p.last}
          </AppText>
        ) : null}
      </View>
      <Gap h={10} />
      <View style={tw`flex-row items-center`}>
        <StepperButton icon="add" onPress={p.onInc} />
        <View style={tw`flex-1 items-center`}>
          <View style={tw`flex-row items-baseline`}>
            <AppText weight="bold" cls="text-[32px]" style={{ color: p.valueColor ?? DARK }}>
              {p.value}
            </AppText>
            {p.unit ? (
              <>
                <View style={tw`w-1`} />
                <AppText weight="medium" cls="text-base text-body">
                  {p.unit}
                </AppText>
              </>
            ) : null}
          </View>
          <AppText weight="bold" cls="text-[13px]" style={{ color: p.statusColor }}>
            {p.statusText}
          </AppText>
        </View>
        <StepperButton icon="remove" onPress={p.onDec} />
      </View>
      <Gap h={14} />
      <RangeBar min={p.min} max={p.max} optimalMin={p.optimalMin} optimalMax={p.optimalMax} value={p.current} />
      <Gap h={8} />
      <View style={tw`flex-row`}>
        <View style={tw`flex-1 items-start`}>
          <AppText weight="medium" cls="text-xs text-muted">
            {fmt(p.min)}
          </AppText>
        </View>
        <View style={[tw`items-center`, { flex: 2 }]}>
          <AppText weight="bold" cls="text-xs text-body">
            {p.rangeLabel}
          </AppText>
        </View>
        <View style={tw`flex-1 items-end`}>
          <AppText weight="medium" cls="text-xs text-muted">
            {fmt(p.max)}
          </AppText>
        </View>
      </View>
      {p.warning ? (
        <>
          <Gap h={12} />
          <View style={tw`w-full px-3 py-[10px] bg-[#FCEFE0] rounded-lg flex-row items-center`}>
            <FlutterIcon name="warning-amber" size={22} color={ORANGE} />
            <View style={tw`w-2`} />
            <AppText weight="medium" cls="flex-1 text-[13px] text-warning">
              {p.warning}
            </AppText>
          </View>
        </>
      ) : null}
    </View>
  );
}

// ─── Photos ────────────────────────────────────────────────────

/** Photo tile; the grey backdrop doubles as Flutter's errorBuilder placeholder. */
function PhotoBox({ path, height, cls = "" }: { path: string | null; height?: number; cls?: string }) {
  return (
    <View style={[tw`w-full rounded-lg overflow-hidden bg-nav-line ${cls}`, height != null ? { height } : null]}>
      {path ? <Image source={{ uri: assetUrl(path) }} style={tw`w-full h-full`} contentFit="cover" /> : null}
    </View>
  );
}

/** Photo + top-right remove (x) button */
function PhotoTile({ path, onRemove, height, style }: { path: string; onRemove: () => void; height?: number; style?: object }) {
  return (
    <View style={[{ width: "100%" }, height != null ? { height } : null, style]}>
      <PhotoBox path={path} cls="h-full" />
      <Pressable onPress={onRemove} style={tw`absolute top-[6px] right-[6px] w-5 h-5 rounded-full bg-white items-center justify-center`}>
        <FlutterIcon name="close" size={13} color={DARK} />
      </Pressable>
    </View>
  );
}

function PhotoWithLabel({ path, label, labelColor, height }: { path: string | null; label: string; labelColor: string; height: number }) {
  return (
    <View style={tw`items-stretch`}>
      <PhotoBox path={path} height={height} />
      <Gap h={6} />
      <AppText weight="semibold" cls="text-[13px] text-center" style={{ color: labelColor }}>
        {label}
      </AppText>
    </View>
  );
}

/** Before / After side-by-side card (After Photos + Review step) */
function SideBySideCard({ c, height }: C & { height: number }) {
  return (
    <View style={tw`p-2 ${cardCls} flex-row`}>
      <View style={tw`flex-1`}>
        <PhotoWithLabel path={c.beforePhotos[0] ?? null} label="Before Service" labelColor={DARK} height={height} />
      </View>
      <View style={tw`w-1`} />
      <View style={tw`flex-1`}>
        <PhotoWithLabel path={c.afterPhotos[0] ?? null} label="After Service" labelColor={GREEN} height={height} />
      </View>
    </View>
  );
}

function UploadTile({ onPress, height }: { onPress: () => void; height: number }) {
  return (
    <Pressable onPress={onPress}>
      <Dashed color="#D1D5DB" bg="#FFFFFF">
        <View style={[tw`w-full items-center justify-center`, { height: height - 2 }]}>
          <FlutterIcon name="add" size={30} color="#4B5563" />
        </View>
      </Dashed>
    </Pressable>
  );
}

async function pickPhoto(c: ServiceVisitController, isBefore: boolean) {
  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
  if (!picked.canceled && picked.assets[0]) {
    if (isBefore) c.addBeforePhoto(picked.assets[0].uri);
    else c.addAfterPhoto(picked.assets[0].uri);
  }
}

function PhotoStep({ c, isBefore }: C & { isBefore: boolean }) {
  const photos = isBefore ? c.beforePhotos : c.afterPhotos;
  const remove = isBefore ? c.removeBeforePhoto : c.removeAfterPhoto;

  let content: ReactNode;
  if (photos.length === 1) {
    content = <PhotoTile path={photos[0]} onRemove={() => remove(photos[0])} height={136} />;
  } else {
    // 2-column grid, spacing 10, childAspectRatio 1.2
    const rows: string[][] = [];
    for (let i = 0; i < photos.length; i += 2) rows.push(photos.slice(i, i + 2));
    content = (
      <View style={{ gap: 10 }}>
        {rows.map((row, r) => (
          <View key={r} style={tw`flex-row`}>
            {row.map((path, k) => (
              <View key={k} style={[tw`flex-1`, k === 1 ? tw`ml-[10px]` : null]}>
                <PhotoTile path={path} onRemove={() => remove(path)} style={{ aspectRatio: 1.2 }} />
              </View>
            ))}
            {row.length === 1 ? <View style={tw`flex-1 ml-[10px]`} /> : null}
          </View>
        ))}
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={tw`px-4 pb-4`} showsVerticalScrollIndicator={false}>
      <Subtitle text="Take photos of the pool" />
      <Gap h={20} />
      <SectionLabel text={isBefore ? "Upload Before Photos" : "Upload After Photos"} />
      {photos.length === 0 ? (
        <UploadTile onPress={() => pickPhoto(c, isBefore)} height={156} />
      ) : (
        <View style={tw`items-stretch`}>
          {content}
          <Gap h={10} />
          <Pressable onPress={() => pickPhoto(c, isBefore)} style={tw`py-1 flex-row items-center self-start`}>
            <FlutterIcon name="add" size={20} color={PRIMARY} />
            <View style={tw`w-1`} />
            <AppText weight="bold" cls="text-sm text-primary">
              Add another photo
            </AppText>
          </Pressable>
        </View>
      )}
      {!isBefore ? (
        <>
          <Gap h={20} />
          <SectionLabel text="Side-By-Side Verification" />
          <SideBySideCard c={c} height={125} />
        </>
      ) : null}
    </ScrollView>
  );
}

// ═══ STEP 0 — Confirm Pool ═══════════════════════════════════
function ConfirmPool({ c }: C) {
  const { visit, pool, customer, property } = c.visit;
  const image = assetUrl(pool?.photos?.[0]);
  const address = [property?.address, property?.city].filter(Boolean).join(", ");
  return (
    <ScrollView contentContainerStyle={tw`px-4 pb-4`} showsVerticalScrollIndicator={false}>
      <Subtitle text="Check the pool details and start the visit." />
      <Gap h={16} />
      <View style={tw`w-full p-2 ${cardCls}`}>
        <View style={tw`h-[205px] w-full rounded-lg overflow-hidden bg-nav-line`}>
          {image ? <Image source={{ uri: image }} style={tw`w-full h-full`} contentFit="cover" /> : null}
        </View>
        <Gap h={10} />
        <AppText weight="bold" cls="text-[22px]">
          {customer?.name ?? pool?.name ?? ""}
        </AppText>
        <Gap h={2} />
        <AppText weight="medium" cls="text-base text-muted">
          {address}
        </AppText>
        {visit?.title ? (
          <>
            <Gap h={4} />
            <AppText cls="text-sm text-muted">{`Service type: ${visit.title}`}</AppText>
          </>
        ) : null}
        <Gap h={4} />
      </View>
      <Gap h={4} />
      {/* Pool data verification opens from here (owner decision D-11) */}
      <View style={tw`items-center`}>
        <Pressable
          onPress={() => go("/(main)/pool-data-verification", { jobId: c.visit.visitId ?? "" })}
          style={({ pressed }) => [tw`h-12 px-3 items-center justify-center`, { opacity: pressed ? 0.6 : 1 }]}
        >
          <AppText weight="semibold" cls="text-sm text-primary">
            Pool details not right? Verify pool data
          </AppText>
        </Pressable>
      </View>
    </ScrollView>
  );
}

// ═══ STEP 2 — Water Readings ═════════════════════════════════
const READING_LABEL: Record<ReadingKey, string> = { ph: "pH", chlorine: "Chlorine", alkalinity: "Alkalinity", temperature: "Temperature" };
const showNum = (key: ReadingKey, v: number) => (key === "ph" || key === "chlorine" ? v.toFixed(1) : String(Math.round(v)));

function WaterReadings({ c }: C) {
  // min / max / good band / unit come from the backend water ranges (GET /catalog/field)
  const sections: ReadingProps[] = READING_KEYS.map((key) => {
    const range = c.ranges[key];
    const value = c.readings[key];
    const state = readingState(range, value);
    const optimal = state === "ok";
    return {
      label: READING_LABEL[key],
      last: key === "temperature" ? undefined : c.lastLabel(key),
      unit: range?.unit || (key === "temperature" ? "°C" : undefined),
      value: showNum(key, value),
      valueColor: optimal ? DARK : ORANGE,
      statusText: optimal ? "Optimal" : state === "low" ? "Low" : `High (> ${range?.goodTo})`,
      statusColor: optimal ? GREEN : ORANGE,
      min: range?.min ?? 0,
      max: range?.max ?? 100,
      optimalMin: range?.goodFrom ?? 0,
      optimalMax: range?.goodTo ?? 0,
      current: value,
      rangeLabel: range ? `${fmt(range.goodFrom)}–${fmt(range.goodTo)}` : "",
      onInc: () => c.bump(key, 1),
      onDec: () => c.bump(key, -1),
      warning: state === "high" && key === "alkalinity" ? "Alkalinity high – add acid dose slowly" : undefined,
    };
  });

  return (
    <ScrollView contentContainerStyle={tw`px-4 pb-4`} showsVerticalScrollIndicator={false}>
      <Subtitle text="Update the readings or keep the previous values." />
      <Gap h={16} />
      <View style={tw`${cardCls}`}>
        {sections.map((s, i) => (
          <View key={s.label}>
            <ReadingSection {...s} />
            {i !== sections.length - 1 ? <View style={tw`mx-[10px] h-px bg-nav-line`} /> : null}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

// ═══ STEP 3 — Work Done ═══════════════════════════════════════
const Divider = () => <View style={tw`h-px bg-nav-line`} />;

function TasksCard({ c }: C) {
  return (
    <View style={tw`px-2 py-1 ${cardCls}`}>
      {c.tasks.map((t, i) => (
        <View key={t.label}>
          <Pressable onPress={() => c.toggleTask(i)} style={tw`px-2 py-[11px] flex-row items-center`}>
            <CheckBox checked={t.checked} />
            <View style={tw`w-[10px]`} />
            <AppText weight="bold" cls="flex-1 text-base">
              {t.label}
            </AppText>
          </Pressable>
          {i !== c.tasks.length - 1 ? <Divider /> : null}
        </View>
      ))}
    </View>
  );
}

function ChemicalRow({ c, i }: C & { i: number }) {
  const chem = c.chemicals[i];
  const qty = chem.quantity;
  const step = chemicalStep(chem.unit);
  const digits = step < 1 ? 1 : 0;

  // Unselected: simple row + divider
  if (!chem.selected) {
    return (
      <View>
        <Pressable onPress={() => c.toggleChemical(i)} style={tw`px-2 py-[11px] flex-row items-center`}>
          <CheckBox checked={false} />
          <View style={tw`w-[10px]`} />
          <AppText weight="bold" cls="flex-1 text-base">
            {chem.name}
          </AppText>
        </Pressable>
        <Divider />
      </View>
    );
  }

  // Selected: grey box with quantity stepper
  return (
    <View style={tw`my-0.5 p-2 bg-surface rounded-lg`}>
      <Pressable onPress={() => c.toggleChemical(i)} style={tw`flex-row items-center`}>
        <CheckBox checked />
        <View style={tw`w-[10px]`} />
        <AppText weight="bold" cls="flex-1 text-base">
          {chem.name}
        </AppText>
        <View style={tw`px-3 py-[6px] bg-[#EAF3FF] rounded-xl border border-primary`}>
          <AppText weight="bold" cls="text-sm text-primary">
            {`${qty.toFixed(digits)} ${chem.unit}`}
          </AppText>
        </View>
      </Pressable>
      <Gap h={6} />
      <AppText weight="semibold" cls="text-sm">
        How Much
      </AppText>
      <Gap h={8} />
      <View style={tw`flex-row items-center`}>
        <StepperButton icon="add" white onPress={() => c.setChemicalQuantity(i, Math.round((chem.quantity + step) * 100) / 100)} />
        <View style={tw`w-2`} />
        <View style={tw`flex-1 h-12 items-center justify-center bg-white rounded-lg border border-nav-line`}>
          <AppText weight="semibold" cls="text-base">
            {`${qty.toFixed(digits)} ${chem.unit}`}
          </AppText>
        </View>
        <View style={tw`w-2`} />
        <StepperButton
          icon="remove"
          white
          onPress={() => {
            const next = Math.round((chem.quantity - step) * 100) / 100;
            if (next >= step) c.setChemicalQuantity(i, next);
          }}
        />
      </View>
      {/* D-11: the office needs a reason once the amount is over the allowance (known from an earlier submit, or after the backend asked) */}
      {(chem.allowance != null && chem.quantity > chem.allowance) || c.reasonRequired ? (
        <View>
          <Gap h={12} />
          <AppText weight="semibold" cls="text-sm">
            Reason for the extra chemicals
          </AppText>
          <Gap h={8} />
          <View style={tw`h-16 p-3 bg-white rounded-lg border border-nav-line`}>
            <TextInput
              value={chem.reason ?? ""}
              onChangeText={(t) => c.setChemicalReason(i, t)}
              multiline
              textAlignVertical="top"
              placeholder="Optional"
              placeholderTextColor="#5E6062"
              style={[FLUTTER_INPUT_ML, [tw`flex-1 p-0 text-sm text-ink`, { fontFamily: fontFamily(chem.reason ? "medium" : "regular"), lineHeight: 21 }]]}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function ChemicalsCard({ c, onAdd }: C & { onAdd: () => void }) {
  return (
    <View style={tw`p-2 ${cardCls}`}>
      {c.chemicals.map((_, i) => (
        <ChemicalRow key={i} c={c} i={i} />
      ))}
      <Pressable onPress={onAdd} style={tw`py-3 flex-row items-center justify-center`}>
        <FlutterIcon name="add" size={24} color={PRIMARY} />
        <View style={tw`w-[6px]`} />
        <AppText weight="bold" cls="text-base text-primary">
          Something else
        </AppText>
      </Pressable>
    </View>
  );
}

function PartsCard({ c, onAdd }: C & { onAdd: () => void }) {
  return (
    <View>
      {c.parts.map((p, i) => (
        <View key={i} style={tw`mb-2 px-3 py-[10px] ${cardCls} flex-row items-center`}>
          <View style={tw`flex-1`}>
            <AppText weight="bold" cls="text-lg">
              {p.name}
            </AppText>
            {p.info ? (
              <>
                <Gap h={2} />
                <AppText weight="medium" cls="text-base text-muted">
                  {p.info}
                </AppText>
              </>
            ) : null}
          </View>
          <View style={tw`w-[6px]`} />
          <View style={tw`w-12 h-10 items-center justify-center bg-surface rounded-lg border border-nav-line`}>
            <AppText weight="bold" cls="text-[15px]">
              {`x${p.quantity}`}
            </AppText>
          </View>
          <View style={tw`w-[6px]`} />
          <Pressable onPress={() => {}} style={tw`w-[34px] h-[34px] items-center justify-center bg-[#EAF3FF] rounded-lg`}>
            <FlutterIcon name="edit_outlined" size={20} color={PRIMARY} />
          </Pressable>
          <View style={tw`w-1`} />
          <Pressable onPress={() => c.removePart(i)} style={tw`w-[34px] h-[34px] items-center justify-center bg-[#FDECEC] rounded-lg`}>
            <FlutterIcon name="delete-outline" size={20} color="#E5484D" />
          </Pressable>
        </View>
      ))}
      <Gap h={4} />
      <OutlinedAddButton text="Add another part" onPress={onAdd} />
    </View>
  );
}

function EquipmentCard({ c, onAdd, onReplace }: C & { onAdd: () => void; onReplace: (id: string) => void }) {
  const count = c.equipmentSection.length;
  return (
    <View>
      <View style={tw`${cardCls}`}>
        {c.equipmentSection.map((e, i) => {
          const serialText = e.serial ? `S/N: ${e.serial}` : "No serial number";
          return (
            <View key={e.id}>
              <View style={tw`px-3 py-[10px] flex-row items-center`}>
                <View style={tw`flex-1`}>
                  <AppText weight="bold" cls="text-base">
                    {e.name}
                  </AppText>
                  <Gap h={4} />
                  <AppText cls="text-sm text-muted">{serialText}</AppText>
                  <Gap h={8} />
                  {/* ticked = working fine; unticked = needs attention (status + notes below) */}
                  <Pressable onPress={() => c.toggleEquipment(i)} style={tw`flex-row items-center self-start`}>
                    <CheckBox checked={e.checked} />
                    <View style={tw`w-2`} />
                    <AppText weight="semibold" cls="text-sm">
                      Working OK
                    </AppText>
                  </Pressable>
                </View>
                <View style={tw`w-2`} />
                <Pressable
                  onPress={() => onReplace(e.id)}
                  style={[tw`px-3 py-[7px] bg-[#EAF3FF] rounded-xl border`, { borderColor: "rgba(22,104,214,0.102)" }]}
                >
                  <AppText weight="bold" cls="text-sm text-primary">
                    Replace
                  </AppText>
                </Pressable>
              </View>
              {!e.checked ? (
                <View style={tw`px-3 pb-3`}>
                  <AppText weight="semibold" cls="text-sm">
                    Needs attention
                  </AppText>
                  <Gap h={8} />
                  <View style={tw`flex-row`}>
                    {ATTENTION_STATUSES.map((s) => {
                      const on = e.status === s.value;
                      return (
                        <Pressable
                          key={s.value}
                          onPress={() => c.setEquipmentStatus(i, s.value)}
                          style={tw`mr-2 px-3 py-[7px] rounded-xl border ${on ? "bg-[#EAF3FF] border-primary" : "bg-white border-nav-line"}`}
                        >
                          <AppText weight="bold" cls={`text-sm ${on ? "text-primary" : "text-muted"}`}>
                            {s.label}
                          </AppText>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Gap h={8} />
                  <View style={tw`h-16 p-3 bg-white rounded-lg border border-nav-line`}>
                    <TextInput
                      value={e.notes}
                      onChangeText={(t) => c.setEquipmentNotes(i, t)}
                      multiline
                      textAlignVertical="top"
                      placeholder="Notes (optional)"
                      placeholderTextColor="#5E6062"
                      style={[FLUTTER_INPUT_ML, [tw`flex-1 p-0 text-sm text-ink`, { fontFamily: fontFamily(e.notes ? "medium" : "regular"), lineHeight: 21 }]]}
                    />
                  </View>
                </View>
              ) : null}
              {i !== count - 1 ? <Divider /> : null}
            </View>
          );
        })}
      </View>
      <Gap h={12} />
      <OutlinedAddButton text="Add equipment" onPress={onAdd} />
    </View>
  );
}

function WorkDone({ c, openSheet, onReplace }: C & { openSheet: (s: "chemical" | "part" | "equipment") => void; onReplace: (id: string) => void }) {
  return (
    <ScrollView contentContainerStyle={tw`px-4 pb-4`} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Subtitle text="Record the work completed and items replaced." />
      <Gap h={14} />
      <SectionLabel text="Tasks Selection" />
      <TasksCard c={c} />
      <Gap h={20} />
      <SectionLabel text="Chemicals Instruction" />
      <ChemicalsCard c={c} onAdd={() => openSheet("chemical")} />
      <Gap h={20} />
      <SectionLabel text="Parts Instruction" />
      <PartsCard c={c} onAdd={() => openSheet("part")} />
      <Gap h={20} />
      <SectionLabel text="Equipment Section" />
      <EquipmentCard c={c} onAdd={() => openSheet("equipment")} onReplace={onReplace} />
      <Gap h={16} />
      {/* Request a quote (dashed, light blue) */}
      <Pressable onPress={c.onRequestQuote}>
        <Dashed color="#9CC3F5" radius={12} bg="#EAF3FF">
          <View style={tw`w-full py-3 items-center justify-center`}>
            <AppText weight="bold" cls="text-sm text-primary">
              Needs something replacing? Request a quote
            </AppText>
          </View>
        </Dashed>
      </Pressable>
      <Gap h={14} />
      {/* Parts replaced pill */}
      <View style={tw`items-center`}>
        <View style={tw`px-[22px] py-[10px] bg-surface rounded-xl border border-nav-line`}>
          <AppText weight="semibold" cls="text-sm">
            {`${c.replacedPartsCount} parts replaced`}
          </AppText>
        </View>
      </View>
    </ScrollView>
  );
}

// ═══ STEP 5 — Notes ════════════════════════════════════════════
function NoteCard({ title, value, onChange, placeholder = "Add Note" }: { title: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <View style={tw`w-full p-3 ${cardCls}`}>
      <AppText weight="bold" cls="text-sm text-primary">
        {title}
      </AppText>
      <Gap h={8} />
      <View style={tw`h-20 p-3 bg-surface rounded-lg`}>
        <TextInput
          value={value}
          onChangeText={onChange}
          multiline
          textAlignVertical="top"
          placeholder={placeholder}
          placeholderTextColor="#5E6062"
          // Flutter: typed text Onest 14 w500 ink, hint Onest 14 w400 grey
          style={[FLUTTER_INPUT_ML, [tw`flex-1 p-0 text-sm text-ink`, { fontFamily: fontFamily(value ? "medium" : "regular"), lineHeight: 21 }]]}
        />
      </View>
    </View>
  );
}

function Notes({ c }: C) {
  return (
    <ScrollView contentContainerStyle={tw`px-4 pb-4`} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Subtitle text="Add notes for the customer & office." />
      <Gap h={16} />
      <NoteCard title="Customer Note" value={c.customerNote} onChange={c.setCustomerNote} />
      <Gap h={12} />
      <NoteCard title="Office Notes" value={c.officeNote} onChange={c.setOfficeNote} />
      <Gap h={12} />
      <NoteCard title="Recommendation for the customer" value={c.recommendation} onChange={c.setRecommendation} placeholder="Add Recommendation (optional)" />
    </ScrollView>
  );
}

// ═══ STEP 6 — Review & Complete ══════════════════════════════
/** Section title (blue) + "Edit" (jumps to that step) */
function ReviewSectionHeader({ c, title, step }: C & { title: string; step: number }) {
  return (
    <View style={tw`pb-2 flex-row items-center justify-between`}>
      <AppText weight="bold" cls="text-sm text-primary">
        {title}
      </AppText>
      <Pressable onPress={() => c.setCurrentStep(step)} style={tw`pl-3`}>
        <AppText weight="semibold" cls="text-sm text-muted">
          Edit
        </AppText>
      </Pressable>
    </View>
  );
}

/** Grey stat box (pH / Chlorine / Alkalinity / Temp) */
function ReviewStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={tw`py-2 bg-surface rounded-lg border border-nav-line items-center`}>
      <AppText weight="medium" cls="text-xs text-muted">
        {label}
      </AppText>
      <Gap h={2} />
      <AppText weight="bold" cls="text-2xl">
        {value}
      </AppText>
    </View>
  );
}

/** Collapsible "N routine tasks completed" */
function RoutineTasksSection({ tasks }: { tasks: string[] }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={tw`items-stretch`}>
      <Pressable onPress={() => setExpanded((e) => !e)} style={tw`py-[6px] flex-row items-center`}>
        <AppText weight="bold" cls="flex-1 text-sm text-primary">
          {`${tasks.length} routine tasks completed`}
        </AppText>
        <FlutterIcon name={expanded ? "keyboard-arrow-up" : "keyboard-arrow-down"} size={20} color={DARK} />
      </Pressable>
      {expanded ? (
        <>
          <Gap h={6} />
          <View style={tw`${cardCls}`}>
            {tasks.map((t, i) => (
              <View key={i}>
                <View style={tw`px-3 py-3 flex-row items-center`}>
                  <View style={tw`w-[22px] h-[22px] rounded-full bg-[#DCFCE7] items-center justify-center`}>
                    <FlutterIcon name="check" size={14} color="#16C060" />
                  </View>
                  <View style={tw`w-[10px]`} />
                  <AppText weight="semibold" cls="flex-1 text-sm">
                    {t}
                  </AppText>
                </View>
                {i !== tasks.length - 1 ? <Divider /> : null}
              </View>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

function ReviewComplete({ c }: C) {
  const total = c.elapsedSeconds;
  const timeOnSite = `${Math.floor(total / 60)}m ${String(total % 60).padStart(2, "0")}s`;

  return (
    <ScrollView contentContainerStyle={tw`px-4 pb-4`} showsVerticalScrollIndicator={false}>
      <Subtitle text="Add notes for the customer & office." />
      <Gap h={16} />

      {/* Time on site */}
      <View style={tw`w-full py-[14px] ${cardCls} items-center`}>
        <AppText weight="medium" cls="text-base text-body">
          Time On Site
        </AppText>
        <Gap h={2} />
        <AppText weight="bold" cls="text-[30px]">
          {timeOnSite}
        </AppText>
      </View>
      <Gap h={16} />

      {/* Water chemistry */}
      <ReviewSectionHeader c={c} title="Water Chemistry" step={2} />
      <View style={tw`p-2 ${cardCls} flex-row`}>
        <View style={tw`flex-1`}>
          <ReviewStat label="pH" value={showNum("ph", c.readings.ph)} />
        </View>
        <View style={tw`w-[6px]`} />
        <View style={tw`flex-1`}>
          <ReviewStat label="Chlorine" value={showNum("chlorine", c.readings.chlorine)} />
        </View>
        <View style={tw`w-[6px]`} />
        <View style={tw`flex-1`}>
          <ReviewStat label="Alkalinity" value={showNum("alkalinity", c.readings.alkalinity)} />
        </View>
        <View style={tw`w-[6px]`} />
        <View style={tw`flex-1`}>
          <ReviewStat label="Temp" value={`${showNum("temperature", c.readings.temperature)}°C`} />
        </View>
      </View>
      <Gap h={16} />

      {/* Tasks, chemical & parts */}
      <ReviewSectionHeader c={c} title="Tasks, Chemical & Parts" step={3} />
      {[
        ...c.chemicals.filter((x) => x.selected).map((x) => ({ name: x.name, info: `${x.quantity} ${x.unit}` })),
        ...c.parts.map((p) => ({ name: p.name, info: `${p.info ? `${p.info} · ` : ""}x${p.quantity}` })),
      ].map((p, i) => (
        <View key={i} style={tw`w-full mb-2 px-3 py-[10px] ${cardCls}`}>
          <AppText weight="bold" cls="text-base">
            {p.name}
          </AppText>
          <Gap h={2} />
          <AppText weight="medium" cls="text-sm text-muted">
            {p.info}
          </AppText>
        </View>
      ))}
      <RoutineTasksSection tasks={c.tasks.filter((t) => t.checked).map((t) => t.label)} />
      <Gap h={16} />

      {/* Side-by-side */}
      <ReviewSectionHeader c={c} title="Side-By-Side Verification" step={4} />
      <SideBySideCard c={c} height={140} />
    </ScrollView>
  );
}

// ═══ Screen ══════════════════════════════════════════════════
const BUTTON_TEXT = [
  "Confirm Arrival",
  "Continue",
  "Continue to work performed",
  "Continue to after photos",
  "Continue to notes",
  "Continue to final review",
  "Complete Service",
];

/** the visit can be worked on only before it is submitted */
const FLOW_STATUSES = ["SCHEDULED", "ASSIGNED", "EN_ROUTE", "IN_PROGRESS"];

function FlowHeader({ onBack }: { onBack: () => void }) {
  return (
    <View style={tw`px-4 py-3`}>
      <Pressable onPress={onBack} style={tw`w-10 h-10`}>
        <GradientView cls="w-10 h-10 rounded-full items-center justify-center">
          <FlutterIcon name="arrow-back-ios-new" size={16} color="#FFFFFF" />
        </GradientView>
      </Pressable>
    </View>
  );
}

export default function ServiceVisitScreen() {
  const { jobId } = useLocalSearchParams<{ jobId?: string }>();
  const visit = useVisitContext(jobId);
  const { catalog, error: catalogError, refetch: refetchCatalog } = useFieldCatalog();
  // The draft saves do not refresh the cached visit, so the flow always starts from a fresh `GET /visits/:id`
  // (otherwise reopening it would rebuild the store from an out-of-date draft and overwrite the saved one).
  const [fresh, setFresh] = useState(false);
  const { refetch: refetchVisit } = visit;
  const loadFresh = useCallback(() => {
    refetchVisit()
      .then((r) => {
        if (r.isSuccess) setFresh(true);
      })
      .catch(() => {});
  }, [refetchVisit]);
  useEffect(() => {
    if (jobId) loadFresh();
  }, [jobId, loadFresh]);

  // decided once, when the fresh visit arrives: the visit turns SUBMITTED by the submit itself and the flow must stay on screen
  const [mode, setMode] = useState<"flow" | "blocked" | null>(null);
  if (mode === null && fresh && visit.loaded) setMode(FLOW_STATUSES.includes(visit.status ?? "") ? "flow" : "blocked");

  // The flow needs the visit (ids, pool, equipment, draft) and the catalog (tasks, chemicals, ranges): wait for them, or show why they could not load
  if (!visit.loaded || !catalog || mode === null) {
    return (
      <SafeAreaView style={tw`flex-1 bg-screen`}>
        <FlowHeader onBack={() => router.back()} />
        <QueryState
          isLoading={!visit.error && !catalogError && jobId !== undefined}
          error={visit.error ?? catalogError ?? (jobId ? undefined : { message: "No visit selected." })}
          onRetry={() => {
            loadFresh();
            refetchCatalog();
          }}
        />
      </SafeAreaView>
    );
  }

  if (mode === "blocked") {
    return (
      <SafeAreaView style={tw`flex-1 bg-screen`}>
        <FlowHeader onBack={() => router.back()} />
        <QueryState
          isEmpty
          emptyText={
            visit.status === "SUBMITTED" || visit.status === "COMPLETED"
              ? "This service has already been submitted. Open it from My Works to see the report."
              : "This visit can no longer be worked on."
          }
        />
      </SafeAreaView>
    );
  }

  return <ServiceVisitFlow visit={visit} catalog={catalog} />;
}

function ServiceVisitFlow({ visit, catalog }: { visit: VisitContext; catalog: FieldCatalog }) {
  const c = useServiceVisitController(visit, catalog);
  const [sheet, setSheet] = useState<"chemical" | "part" | "equipment" | null>(null);
  /** equipment id being replaced (opens the equipment sheet in replace mode) */
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const closeEquipmentSheet = () => {
    setSheet(null);
    setReplacingId(null);
  };
  const step = c.currentStep;
  const busy = c.isSaving || c.isSubmitting;

  // back = previous step (the draft stays in the store and on the server); step 0 leaves the flow
  const onBack = () => {
    if (busy) return;
    if (step === 0) {
      if (router.canGoBack()) router.back();
    } else {
      c.previousStep(() => router.back());
    }
  };

  // Android's back button does the same instead of dropping the whole flow
  const onBackRef = useRef(onBack);
  useEffect(() => {
    onBackRef.current = onBack;
  });
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (c.submittedVisible) return true;
      onBackRef.current();
      return true;
    });
    return () => sub.remove();
  }, [c.submittedVisible]);

  const renderStep = () => {
    switch (step) {
      case 0:
        return <ConfirmPool c={c} />;
      case 1:
        return <PhotoStep c={c} isBefore />;
      case 2:
        return <WaterReadings c={c} />;
      case 3:
        return (
          <WorkDone
            c={c}
            openSheet={setSheet}
            onReplace={(id) => {
              setReplacingId(id);
              setSheet("equipment");
            }}
          />
        );
      case 4:
        return <PhotoStep c={c} isBefore={false} />;
      case 5:
        return <Notes c={c} />;
      default:
        return <ReviewComplete c={c} />;
    }
  };

  return (
    <ServiceVisitContext.Provider value={c}>
      <SafeAreaView style={tw`flex-1 bg-screen`}>
        {/* Header: back + timer (timer hidden on step 0) */}
        <View style={tw`px-4 py-3 flex-row items-center justify-between`}>
          <Pressable onPress={onBack} style={tw`w-10 h-10`}>
            <GradientView cls="w-10 h-10 rounded-full items-center justify-center">
              <FlutterIcon name="arrow-back-ios-new" size={16} color="#FFFFFF" />
            </GradientView>
          </Pressable>
          {step !== 0 ? (
            <View style={tw`px-3 py-[9px] bg-[#EAF3FF] rounded-xl border border-primary flex-row items-center`}>
              <FlutterIcon name="access-time" size={18} color={PRIMARY} />
              <View style={tw`w-[6px]`} />
              <AppText weight="bold" cls="text-sm text-primary">
                {c.elapsedLabel}
              </AppText>
            </View>
          ) : null}
        </View>

        {/* Progress bar */}
        <View style={tw`px-4 pt-2 pb-0.5 items-stretch`}>
          <View style={tw`flex-row`}>
            {Array.from({ length: TOTAL_STEPS }, (_, index) => {
              const isCompleted = index <= step;
              const seg = [tw`flex-1 h-[10px] rounded-[7px] overflow-hidden`, { marginRight: index === TOTAL_STEPS - 1 ? 0 : 3 }];
              return isCompleted ? (
                <GradientView key={index} style={seg} />
              ) : (
                <View key={index} style={[...seg, tw`bg-line`]} />
              );
            })}
          </View>
          <Gap h={14} />
          <AppText weight="bold" cls="text-[30px]">
            {STEP_TITLES[step]}
          </AppText>
        </View>

        <View style={tw`flex-1`}>{renderStep()}</View>

        {/* Bottom button */}
        <View style={tw`px-4 py-2`}>
          <GradientButton text={step === 0 && !c.onTheWay ? "I'm on my way" : BUTTON_TEXT[step]} height={52} onPress={c.onContinue} disabled={busy} />
          {step === 0 && !c.onTheWay ? (
            <View style={tw`items-center`}>
              <Pressable onPress={c.arrivedAlready} disabled={busy} style={({ pressed }) => [tw`h-12 min-w-16 px-3 items-center justify-center`, { opacity: pressed ? 0.6 : 1 }]}>
                <AppText weight="semibold" cls="text-sm text-body">
                  I have already arrived
                </AppText>
              </Pressable>
            </View>
          ) : null}
          {step === 2 ? (
            // M3 TextButton: 40px tall but MaterialTapTargetSize.padded reserves 48px in the layout
            <View style={tw`items-center`}>
              <Pressable onPress={c.onContinue} disabled={busy} style={({ pressed }) => [tw`h-12 min-w-16 px-3 items-center justify-center`, { opacity: pressed ? 0.6 : 1 }]}>
                <AppText weight="semibold" cls="text-sm text-body">
                  Need no changes
                </AppText>
              </Pressable>
            </View>
          ) : null}
        </View>
      </SafeAreaView>

      <AddChemicalSheet visible={sheet === "chemical"} onClose={() => setSheet(null)} />
      <AddPartSheet visible={sheet === "part"} onClose={() => setSheet(null)} />
      <AddEquipmentSheet visible={sheet === "equipment"} onClose={closeEquipmentSheet} replacingId={replacingId} />
      <ServiceSubmittedDialog visible={c.submittedVisible} flags={c.flags} />
    </ServiceVisitContext.Provider>
  );
}
