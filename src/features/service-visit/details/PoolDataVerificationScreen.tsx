import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Modal, Pressable, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCorrectPoolMutation } from "@/api/poolsApi";
import type { PoolCorrectionChanges } from "@/api/types";
import { AppText, fontFamily } from "@/components/ui/AppText";
import GradientButton from "@/components/ui/GradientButton";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { getErrorMessage } from "@/lib/errors";
import { errorMsg, successMsg } from "@/lib/toast";
import tw from "@/lib/tailwind";
import { useVisitContext, type VisitContext } from "../useVisitContext";
import { FLUTTER_INPUT } from "@/lib/flutterText";
import FlutterIcon from "@/components/ui/FlutterIcon";

const WARN = "#EF9A3C";
/** Display text -> backend enum value (Q-47). The backend water type enum includes BROMINE. */
type Option = { label: string; value: string };
const POOL_TYPES: Option[] = [
  { label: "Residential", value: "RESIDENTIAL" },
  { label: "Commercial", value: "COMMERCIAL" },
];
const WATER_TYPES: Option[] = [
  { label: "Chlorine", value: "CHLORINE" },
  { label: "Saltwater", value: "SALTWATER" },
  { label: "Bromine", value: "BROMINE" },
];
const SURFACE_MATERIALS: Option[] = [
  { label: "Tile", value: "TILE" },
  { label: "Liner / Vinyl", value: "LINER_VINYL" },
  { label: "Polyester / Fibreglass", value: "POLYESTER_FIBREGLASS" },
];

/** Value the pool has now, if it is one of the options (UNKNOWN, OTHER or empty -> nothing selected). */
const known = (options: Option[], value?: string) => (options.some((o) => o.value === value) ? (value as string) : "");
const labelOf = (options: Option[], value: string) => options.find((o) => o.value === value)?.label ?? "";

const FIELD_LABEL: Record<string, string> = { poolType: "pool type", volumeM3: "volume", waterType: "water type", surfaceType: "surface material" };

/** Port of feature/service_visit/pool_data_verification_screen.dart + PoolDataVerificationController. Opened from the visit's step 0 with the route param `jobId`. */
export default function PoolDataVerificationScreen() {
  const { jobId } = useLocalSearchParams<{ jobId?: string }>();
  const visit = useVisitContext(jobId);
  if (!visit.loaded || !visit.pool) {
    return (
      <SafeAreaView style={tw`flex-1 bg-screen`}>
        <View style={tw`px-4 pt-3`}>
          <ScreenHeader title="Pool Data Verification" />
        </View>
        <QueryState
          isLoading={visit.isLoading}
          error={visit.error ?? (jobId ? undefined : { message: "No visit selected." })}
          isEmpty={visit.loaded}
          emptyText="This visit has no pool."
          onRetry={visit.refetch}
        />
      </SafeAreaView>
    );
  }
  return <VerificationForm visit={visit} />;
}

function VerificationForm({ visit }: { visit: VisitContext }) {
  const pool = visit.pool!;
  const address = [visit.property?.address, visit.property?.city, visit.property?.postalCode].filter(Boolean).join(", ");
  const dimensions = [pool.length, pool.width, pool.depth].filter((n) => n != null).join(" x ");
  const [poolType, setPoolType] = useState(known(POOL_TYPES, pool.poolType));
  const [volume, setVolume] = useState(pool.volumeM3 != null ? String(pool.volumeM3) : "");
  const [waterType, setWaterType] = useState(known(WATER_TYPES, pool.waterType));
  const [surfaceMaterial, setSurfaceMaterial] = useState(known(SURFACE_MATERIALS, pool.surfaceType)); // required, an empty field is highlighted
  // Get.bottomSheet equivalent
  const [sheet, setSheet] = useState<{ options: Option[]; onSelect: (v: string) => void } | null>(null);
  const [correctPool, { isLoading: saving }] = useCorrectPoolMutation();

  const onApprove = async () => {
    if (saving || surfaceMaterial.length === 0) return;
    // only what changed is sent; nothing changed -> no call, go on
    const changes: PoolCorrectionChanges = {};
    if (poolType && poolType !== pool.poolType) changes.poolType = poolType;
    if (waterType && waterType !== pool.waterType) changes.waterType = waterType;
    if (surfaceMaterial !== pool.surfaceType) changes.surfaceType = surfaceMaterial;
    if (volume.trim() !== "") {
      const v = Number(volume.trim().replace(",", "."));
      if (!Number.isFinite(v) || v < 0) {
        errorMsg("Volume", "Enter a valid volume in m³.");
        return;
      }
      if (v !== pool.volumeM3) changes.volumeM3 = v;
    }
    if (Object.keys(changes).length === 0 || !visit.visitId || !visit.poolId) {
      router.back();
      return;
    }
    const res = await correctPool({ poolId: visit.poolId, body: { visitId: visit.visitId, changes } });
    if ("error" in res) {
      errorMsg("Could not save the corrections", getErrorMessage(res.error));
      return;
    }
    const review = res.data.data.reviewRequired;
    if (review.length) successMsg("Sent to the office", `The office will check the ${review.map((f) => FIELD_LABEL[f] ?? f).join(", ")}.`);
    else successMsg("Pool details updated");
    router.back();
  };

  const label = (text: string, isError = false) => (
    <AppText weight="semibold" cls="text-xs mb-1.5" style={isError ? { color: WARN } : undefined}>
      {text}
    </AppText>
  );

  const readOnlyBox = (value: string) => (
    <View style={tw`w-full px-3 py-3 bg-white rounded-[10px] border border-line`}>
      <AppText weight="semibold" cls="text-[13px]">
        {value}
      </AppText>
    </View>
  );

  const dropdownBox = (value: string, options: Option[], onSelect: (v: string) => void, isError = false) => (
    <Pressable onPress={() => setSheet({ options, onSelect })}>
      <View style={[tw`h-11 px-3 bg-white rounded-[10px] border flex-row items-center`, { borderColor: isError ? WARN : "#E5E7EB" }]}>
        <View style={tw`flex-1`}>
          <AppText weight="semibold" cls="text-[13px]" style={isError ? { color: WARN } : undefined}>
            {value}
          </AppText>
        </View>
        <FlutterIcon name="keyboard-arrow-down" size={20} color={isError ? WARN : "#9CA3AF"} />
      </View>
    </Pressable>
  );

  const surfaceEmpty = surfaceMaterial.length === 0;

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`px-4 pt-3`}>
        <ScreenHeader title="Pool Data Verification" />
      </View>
      <ScrollView style={tw`flex-1`} contentContainerStyle={tw`p-4`} keyboardShouldPersistTaps="handled">
        <AppText weight="medium" cls="text-[13px] text-nav-muted">
          Confirm the pool details are correct.
        </AppText>
        <View style={tw`h-[14px]`} />
        {label("Address")}
        {readOnlyBox(address)}
        <View style={tw`h-3`} />
        {label("Pool Type")}
        {dropdownBox(labelOf(POOL_TYPES, poolType) || "Select", POOL_TYPES, setPoolType)}
        <View style={tw`h-3`} />
        {label("Volume (m³)")}
        <View style={tw`h-11 px-3 bg-white rounded-[10px] border border-line justify-center`}>
          <TextInput
            value={volume}
            onChangeText={setVolume}
            keyboardType="numeric"
            style={[FLUTTER_INPUT, [{ fontFamily: fontFamily("semibold"), fontSize: 13, color: "#1F1A1F", padding: 0 }]]}
          />
        </View>
        <View style={tw`h-3`} />
        {label("Dimensions")}
        {readOnlyBox(dimensions ? `${dimensions} m` : "")}
        <View style={tw`h-3`} />
        {label("Water Type")}
        {dropdownBox(labelOf(WATER_TYPES, waterType) || "Select", WATER_TYPES, setWaterType)}
        <View style={tw`h-3`} />
        {label("Surface Material", surfaceEmpty)}
        {dropdownBox(surfaceEmpty ? "Select" : labelOf(SURFACE_MATERIALS, surfaceMaterial), SURFACE_MATERIALS, setSurfaceMaterial, surfaceEmpty)}
      </ScrollView>
      <View style={tw`px-4 pt-2 pb-4`}>
        <GradientButton text="Approve With Corrections" height={48} onPress={onApprove} disabled={saving} />
      </View>

      <Modal transparent animationType="slide" visible={sheet !== null} onRequestClose={() => setSheet(null)} statusBarTranslucent>
        <View style={tw`flex-1 justify-end bg-black/54`}>
          <Pressable style={tw`absolute top-0 left-0 right-0 bottom-0`} onPress={() => setSheet(null)} />
          <View style={tw`bg-white py-4 rounded-t-[20px]`}>
            {sheet?.options.map((o) => (
              <Pressable
                key={o.value}
                onPress={() => {
                  sheet.onSelect(o.value);
                  setSheet(null);
                }}
                style={({ pressed }) => [tw`h-14 px-4 justify-center`, pressed && tw`bg-black/5`]}
              >
                <AppText weight="semibold" cls="text-sm" style={{ color: "#1F1A1F" }}>
                  {o.label}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
