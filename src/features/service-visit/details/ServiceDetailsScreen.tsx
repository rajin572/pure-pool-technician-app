import { useLocalSearchParams } from "expo-router";
import { Fragment, ReactNode, useState } from "react";
import { Alert, Linking, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { EvaluatedReading, ReportWaterReading, VisitEquipment } from "@/api/types";
import { useCompleteInstallationMutation, useUpdateVisitStatusMutation } from "@/api/visitsApi";
import { AppText } from "@/components/ui/AppText";
import GradientButton from "@/components/ui/GradientButton";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import NetImage from "@/features/home/NetImage";
import { go } from "@/features/profile/nav";
import { assetUrl } from "@/lib/asset";
import { getErrorMessage } from "@/lib/errors";
import tw, { colors } from "@/lib/tailwind";
import { errorMsg, successMsg } from "@/lib/toast";
import { useVisitContext } from "../useVisitContext";
import { dateDMY, humanize, mapsUrl, readingOf, time12, volumeDimensions, waterSurface } from "../visitFormat";
import FlutterIcon from "@/components/ui/FlutterIcon";

const GREEN = "#23C56C";
const CARD = "bg-white rounded-xl border border-line";
/** statuses in which the technician can still start / continue the service */
const OPEN = ["SCHEDULED", "ASSIGNED", "EN_ROUTE", "IN_PROGRESS"];

interface ChemValues {
  ph?: number;
  chlorine?: number;
  alkalinity?: number;
  temperature?: number;
}

const fromReadings = (readings?: (ReportWaterReading | EvaluatedReading)[]): ChemValues => ({
  ph: readingOf(readings, "ph"),
  chlorine: readingOf(readings, "chlorine"),
  alkalinity: readingOf(readings, "alkalinity"),
  temperature: readingOf(readings, "temperature"),
});

const val = (v?: number, suffix = "") => (typeof v === "number" ? `${Math.round(v * 100) / 100}${suffix}` : "-");

const WARRANTY: Record<string, { text: string; color: string } | undefined> = {
  VALID: { text: "Valid", color: GREEN },
  EXPIRED: { text: "Expired", color: "#E5484D" },
};

/** Port of feature/service_visit/service_details_screen.dart + ServiceDetailsController (data: GET /visits/:id) */
export default function ServiceDetailsScreen() {
  const { jobId } = useLocalSearchParams<{ jobId?: string; status?: string }>();
  const v = useVisitContext(jobId);
  const [updateStatus, { isLoading: starting }] = useUpdateVisitStatusMutation();
  const [completeInstallation, { isLoading: completing }] = useCompleteInstallationMutation();
  const [refreshing, setRefreshing] = useState(false);

  if (!v.loaded || !v.visit) {
    return (
      <SafeAreaView style={tw`flex-1 bg-screen`}>
        <View style={tw`px-4 pt-3`}>
          <ScreenHeader title="Service Details" />
        </View>
        <QueryState
          isLoading={v.isLoading}
          error={v.error ?? (jobId ? undefined : { message: "No visit selected." })}
          onRetry={v.refetch}
        />
      </SafeAreaView>
    );
  }

  const visit = v.visit;
  const { pool, customer, property, report } = v;
  const status = visit.status;
  // what the visit really is decides the view (the route param is only a hint from the list that opened it)
  const isCompleted = status === "SUBMITTED" || status === "COMPLETED";
  const canStart = OPEN.includes(status);
  const isInstallation = visit.type === "INSTALLATION";
  const installationDone = !!visit.installationCompletedAt;

  const address = [property?.address, property?.city, property?.postalCode].filter(Boolean).join(", ");
  const customerName = customer?.name ?? pool?.name ?? "";
  const phone = customer?.phone?.trim();
  const avatar = assetUrl(customer?.avatarUrl);
  const maps = mapsUrl(property?.location, address);

  const open = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      errorMsg("Could not open the link", "No app on this phone can open it.");
    }
  };
  const onCall = () => phone && open(`tel:${phone.replace(/\s+/g, "")}`);
  const onNavigate = () => maps && open(maps);

  /** "Start Service": the customer is told the technician is on the way (EN_ROUTE); arrival is confirmed in step 0 of the flow. */
  const onStartService = async () => {
    if (starting) return;
    if (status === "SCHEDULED" || status === "ASSIGNED") {
      const res = await updateStatus({ id: visit._id, body: { status: "EN_ROUTE" } });
      if ("error" in res) {
        errorMsg("Could not start the service", getErrorMessage(res.error));
        return;
      }
    }
    go("/(main)/service-visit", { jobId: visit._id });
  };
  const onReportIssue = () => go("/(main)/report-incident", { poolId: pool?._id ?? "", poolName: pool?.name ?? "", visitId: visit._id });

  const onCompleteInstallation = () =>
    Alert.alert("Complete installation", "Confirm that the physical installation is finished. Maintenance visits start from now.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Confirm",
        onPress: async () => {
          const res = await completeInstallation(visit._id);
          if ("error" in res) errorMsg("Could not complete the installation", getErrorMessage(res.error));
          else successMsg("Installation completed");
        },
      },
    ]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await v.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const label = (text: string) => (
    <AppText weight="bold" cls="text-base text-primary mb-2">
      {text}
    </AppText>
  );

  const gap = (n: number) => <View style={{ height: n }} />;

  const chemBox = (name: string, value: string) => (
    <View style={tw`flex-1 py-2 items-center bg-surface rounded-md border border-line`}>
      <AppText weight="medium" cls="text-xs text-muted">
        {name}
      </AppText>
      <AppText weight="bold" cls="text-xl mt-1">
        {value}
      </AppText>
    </View>
  );

  const chemCard = (c: ChemValues) => (
    <View style={tw`p-[10px] ${CARD}`}>
      <View style={tw`flex-row gap-1.5`}>
        {chemBox("pH", val(c.ph))}
        {chemBox("Chlorine", val(c.chlorine))}
        {chemBox("Alkalinity", val(c.alkalinity))}
        {chemBox("Temp", val(c.temperature, "°C"))}
      </View>
    </View>
  );

  const timeCard = (name: string, value: string) => (
    <View style={tw`flex-1 px-[10px] py-2 ${CARD}`}>
      <AppText weight="medium" cls="text-sm text-muted">
        {name}
      </AppText>
      <AppText weight="bold" cls="text-2xl mt-0.5">
        {value || "-"}
      </AppText>
    </View>
  );

  const photoWithLabel = (url: string | undefined, text: string, labelColor: string) => (
    <View style={tw`flex-1 items-center`}>
      {url ? <NetImage uri={url} height={160} errorHeight={130} radius={6} /> : <View style={tw`w-full h-[130px] rounded-md bg-line`} />}
      <AppText weight="semibold" cls="text-sm mt-1.5" style={{ color: labelColor }}>
        {text}
      </AppText>
    </View>
  );

  const outlineBtn = (icon: ReactNode, text: string, onPress: () => void, highlighted = false) => (
    <Pressable
      onPress={onPress}
      style={[
        tw`flex-1 h-[46px] rounded-xl border items-center justify-center flex-row`,
        { backgroundColor: highlighted ? "#EAF3FF" : "#FFFFFF", borderColor: highlighted ? colors.primary : colors.line },
      ]}
    >
      {icon}
      <View style={tw`w-1.5`} />
      <View style={tw`shrink`}>
        <AppText weight="bold" cls="text-sm text-primary" numberOfLines={1}>
          {text}
        </AppText>
      </View>
    </Pressable>
  );

  const specCol = (name: string, value: string) => (
    <View style={tw`flex-1`}>
      <AppText weight="semibold" cls="text-sm text-muted">
        {name}
      </AppText>
      <AppText weight="bold" cls="text-base mt-0.5">
        {value || "-"}
      </AppText>
    </View>
  );

  const equipmentCard = (e: VisitEquipment) => {
    const badge = WARRANTY[e.warrantyStatus];
    return (
      <View key={e._id} style={tw`p-3 mb-2 flex-row items-center ${CARD}`}>
        <View style={tw`flex-1`}>
          <AppText weight="bold" cls="text-base">
            {[e.brand, e.type].filter(Boolean).join(" ")}
          </AppText>
          {e.model ? (
            <>
              {gap(2)}
              <AppText weight="medium" cls="text-sm text-muted">
                {`Model: ${e.model}`}
              </AppText>
            </>
          ) : null}
          {e.serialNumber ? (
            <>
              {gap(2)}
              <AppText weight="medium" cls="text-xs">
                {e.serialNumber}
              </AppText>
            </>
          ) : null}
        </View>
        {badge ? (
          <View style={[tw`px-[18px] py-1.5 rounded-lg`, { backgroundColor: badge.color }]}>
            <AppText weight="bold" cls="text-sm text-white">
              {badge.text}
            </AppText>
          </View>
        ) : null}
      </View>
    );
  };

  // completed view: this visit's own report
  const doneTasks = (report?.checklist ?? []).filter((t) => t.done).map((t) => t.task);
  const usedItems = [
    ...(report?.chemicals ?? []).map((c) => ({ name: c.name, info: `${c.quantity} ${c.unit}` })),
    ...(report?.parts ?? []).map((p) => ({ name: p.name, info: `x${p.quantity}` })),
  ];
  const beforeUrl = assetUrl(report?.beforePhotos?.[0]?.url);
  const afterUrl = assetUrl(report?.afterPhotos?.[0]?.url);
  const poolImage = assetUrl(pool?.photos?.[0]);

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`px-4 pt-3`}>
        <ScreenHeader title="Service Details" />
      </View>
      <ScrollView
        style={tw`flex-1`}
        contentContainerStyle={tw`px-4 pt-4 pb-6`}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* Customer header */}
        <View>
          {avatar ? <NetImage uri={avatar} width={88} height={88} radius={100} /> : <View style={tw`w-[88px] h-[88px] rounded-full bg-line`} />}
          {gap(10)}
          <AppText weight="bold" cls="text-[22px]">
            {customerName}
          </AppText>
          {gap(2)}
          <AppText weight="medium" cls="text-sm text-muted">
            {address}
          </AppText>
        </View>
        {gap(16)}

        {!isCompleted && report?.status === "SENT_BACK" ? (
          <>
            <View style={tw`w-full p-3 rounded-xl bg-danger-soft`}>
              <AppText weight="bold" cls="text-sm text-danger">
                Report sent back by the office
              </AppText>
              {report.returnReason ? (
                <AppText weight="medium" cls="text-sm text-body mt-1">
                  {report.returnReason}
                </AppText>
              ) : null}
            </View>
            {gap(16)}
          </>
        ) : null}

        {isCompleted ? (
          <>
            <View style={tw`flex-row gap-[10px]`}>
              {timeCard("Arrived", time12(visit.startedAt))}
              {timeCard("Left", time12(visit.fieldCompletedAt))}
            </View>
            {gap(16)}
            {report?.waterReadings?.length ? (
              <>
                {label("Water Chemistry")}
                {chemCard(fromReadings(report.waterReadings))}
                {gap(16)}
              </>
            ) : null}
            {beforeUrl || afterUrl ? (
              <>
                {label("Side-By-Side Verification")}
                <View style={tw`p-[10px] flex-row gap-2 ${CARD}`}>
                  {photoWithLabel(beforeUrl, "Before Service", colors.ink)}
                  {photoWithLabel(afterUrl, "After Service", GREEN)}
                </View>
                {gap(16)}
              </>
            ) : null}
            {usedItems.length > 0 || doneTasks.length > 0 ? label("Tasks, Chemical & Parts") : null}
            <View>
              {usedItems.map((p, i) => (
                <Fragment key={i}>
                  <View style={tw`w-full px-3 py-2 ${CARD}`}>
                    <AppText weight="bold" cls="text-[17px]">
                      {p.name}
                    </AppText>
                    {gap(2)}
                    <AppText weight="medium" cls="text-sm text-muted">
                      {p.info}
                    </AppText>
                  </View>
                  {i !== usedItems.length - 1 ? gap(8) : null}
                </Fragment>
              ))}
            </View>
            {usedItems.length > 0 && doneTasks.length > 0 ? gap(12) : null}
            {doneTasks.length > 0 ? <RoutineTasksCard tasks={doneTasks} /> : null}
          </>
        ) : (
          <>
            {phone || maps ? (
              <>
                <View style={tw`flex-row gap-[10px]`}>
                  {phone ? outlineBtn(<FlutterIcon name="call" size={18} color={colors.primary} />, `Call ${customerName}`, onCall, true) : null}
                  {maps ? outlineBtn(<FlutterIcon name="navigation_outlined" size={18} color={colors.primary} />, "Navigate", onNavigate) : null}
                </View>
                {gap(16)}
              </>
            ) : null}
            {label("Pool Specification")}
            <View style={tw`p-3 ${CARD}`}>
              <View style={tw`flex-row items-start`}>
                {specCol("Pool Name", pool?.name ?? "")}
                {specCol("Pool Type", humanize(pool?.poolType))}
              </View>
              {gap(12)}
              <View style={tw`flex-row items-start`}>
                {specCol("Volume / Dimensions", volumeDimensions(pool))}
                {specCol("Water / Surface", waterSurface(pool))}
              </View>
              {gap(12)}
              {!poolImage ? <View style={tw`h-36 w-full rounded-lg bg-line`} /> : <NetImage uri={poolImage} height={144} errorHeight={120} radius={8} />}
            </View>
            {gap(16)}
            {v.lastVisit ? (
              <>
                <View style={tw`flex-row items-center justify-between`}>
                  <AppText weight="bold" cls="text-base text-primary">
                    {`Last Visit · ${dateDMY(v.lastVisit.date)}`}
                  </AppText>
                  {v.lastVisit.technician ? (
                    <AppText weight="bold" cls="text-sm" style={{ color: GREEN }}>
                      {v.lastVisit.technician}
                    </AppText>
                  ) : null}
                </View>
                {gap(8)}
                {chemCard(fromReadings(v.lastVisit.readings))}
                {gap(16)}
              </>
            ) : null}
            {v.equipment.length > 0 ? (
              <>
                {label("Installed Equipment")}
                {v.equipment.map(equipmentCard)}
                {gap(8)}
              </>
            ) : null}
            {v.officeNote ? (
              <>
                {label("Internal Office Note")}
                <View style={tw`w-full p-3 ${CARD}`}>
                  <AppText weight="medium" cls="text-sm text-muted" style={{ lineHeight: 14 * 1.4 }}>
                    {v.officeNote}
                  </AppText>
                </View>
              </>
            ) : null}
          </>
        )}
      </ScrollView>

      {/* Bottom bar */}
      {canStart ? (
        <View style={tw`w-full px-4 pt-3 pb-4 bg-white border-t border-line`}>
          <GradientButton text="Start Service" height={48} onPress={onStartService} disabled={starting} />
          <Pressable onPress={onReportIssue} style={tw`mt-[10px] items-center`}>
            <AppText weight="bold" cls="text-sm text-danger">
              Report Issue
            </AppText>
          </Pressable>
        </View>
      ) : isCompleted && isInstallation && !installationDone ? (
        // D-11: the design has no installation step; it sits where the submitted state is shown
        <View style={tw`w-full px-4 pt-3 pb-4 bg-white border-t border-line`}>
          <GradientButton text="Complete Installation" height={48} onPress={onCompleteInstallation} disabled={completing} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

/** Collapsible routine tasks (_RoutineTasksCard) */
function RoutineTasksCard({ tasks }: { tasks: string[] }) {
  const [expanded, setExpanded] = useState(true);
  return (
    <View>
      <Pressable onPress={() => setExpanded((v) => !v)} style={tw`flex-row items-center justify-between`}>
        <AppText weight="bold" cls="text-base text-primary">
          {`${tasks.length} routine tasks completed`}
        </AppText>
        <FlutterIcon name={expanded ? "keyboard-arrow-up" : "keyboard-arrow-down"} size={20} color={colors.ink} />
      </Pressable>
      {expanded ? (
        <>
          <View style={tw`h-2`} />
          <View style={tw`${CARD}`}>
            {tasks.map((t, i) => (
              <Fragment key={i}>
                <View style={tw`px-3 py-3 flex-row items-center`}>
                  <View style={tw`w-[30px] h-[30px] rounded-full bg-[#DCFCE7] items-center justify-center`}>
                    <FlutterIcon name="check" size={18} color="#16C060" />
                  </View>
                  <View style={tw`w-[10px]`} />
                  <View style={tw`flex-1`}>
                    <AppText weight="bold" cls="text-[15px]" style={{ lineHeight: 15 * 1.35 }}>
                      {t}
                    </AppText>
                  </View>
                </View>
                {i !== tasks.length - 1 ? <View style={tw`h-px bg-line`} /> : null}
              </Fragment>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}
