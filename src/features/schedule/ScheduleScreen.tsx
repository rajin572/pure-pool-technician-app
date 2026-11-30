import { useFocusEffect } from "expo-router";
import { Fragment, ReactNode, useCallback, useMemo, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetRouteQuery, useGetScheduleCalendarQuery } from "@/api/visitsApi";
import type { RouteStop } from "@/api/types";
import { AppText } from "@/components/ui/AppText";
import QueryState from "@/components/ui/QueryState";
import { timeLabel, visitAddress, visitCustomer, visitTitle } from "@/features/home/visit";
import { go } from "@/features/profile/nav";
import { useAuth } from "@/hooks/useAuth";
import { getErrorMessage } from "@/lib/errors";
import tw, { colors } from "@/lib/tailwind";
import FlutterIcon from "@/components/ui/FlutterIcon";

const PRIMARY = "#1668D6";
const NAVY = "#0B2A4A";
const MUTED_DAY = "#D1D5DB";

// Figma te Sunday column grey dekhano hoise. Na chaile false koro.
const DIM_SUNDAYS = true;
// Figma has no visit dot (Flutter `_showVisitDots` = false). On: the dot marks days that have visits (GET /schedule/calendar).
const SHOW_VISIT_DOTS = true;

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const pad = (n: number) => String(n).padStart(2, "0");
const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Prev/next month er date shoho grid. Row shonkha month onujayi 4-6 hoy. */
function buildMonthCells(month: Date): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const leadingDays = first.getDay(); // Sun=0 ... Sat=6
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((leadingDays + daysInMonth) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - leadingDays + i));
}

const isDone = (stop: RouteStop) => stop.visit.status === "SUBMITTED" || stop.visit.status === "COMPLETED";

/** Port of feature/schedule/schedule_screen.dart + ScheduleController (data: GET /schedule/calendar and GET /routes/:id) */
export default function ScheduleScreen() {
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [refreshing, setRefreshing] = useState(false);
  const { user, isLoading: userLoading, error: userError, refetch: refetchUser } = useAuth();

  // the grid shows the leading / trailing days of the neighbour months, so the range is its first and last cell
  const cells = useMemo(() => buildMonthCells(visibleMonth), [visibleMonth]);
  const from = dateKey(cells[0]);
  const to = dateKey(cells[cells.length - 1]);
  const calendar = useGetScheduleCalendarQuery({ from, to });
  const route = useGetRouteQuery({ technicianId: user?.id ?? "", date: dateKey(selectedDate) }, { skip: !user });
  const visitDays = useMemo(() => new Set((calendar.data?.data.days ?? []).filter((d) => d.total > 0).map((d) => d.date)), [calendar.data]);

  // the tab stays mounted: reload whenever it comes back into focus (not on the first focus)
  const firstFocus = useRef(true);
  const { refetch: refetchCalendar } = calendar;
  const { refetch: refetchRoute } = route;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) firstFocus.current = false;
      else {
        refetchCalendar();
        refetchRoute();
      }
    }, [refetchCalendar, refetchRoute]),
  );
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([calendar.refetch(), user ? route.refetch() : Promise.resolve()]);
    } finally {
      setRefreshing(false);
    }
  };

  const previousMonth = () => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1));
  const nextMonth = () => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1));
  const selectDate = (date: Date) => {
    setSelectedDate(date);
    // Onno month-er date tap korle oi month-e navigate kora
    if (date.getMonth() !== visibleMonth.getMonth() || date.getFullYear() !== visibleMonth.getFullYear()) {
      setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    }
  };
  const hasVisits = (date: Date) => visitDays.has(dateKey(date));
  const onVisitTap = (stop: RouteStop) =>
    go("/(main)/service-details", { jobId: stop.visit._id, status: isDone(stop) ? "completed" : "upcoming" });

  const items = route.currentData?.data ?? [];
  const listLoading = userLoading || route.isLoading || (route.isFetching && !route.currentData);
  const listError = route.error ?? userError;

  const navButton = (icon: "chevron-left" | "chevron-right", onPress: () => void) => (
    <Pressable onPress={onPress} style={tw`w-8 h-8 rounded-full bg-white border border-line items-center justify-center`}>
      <FlutterIcon name={icon} size={20} color={colors.ink} />
    </Pressable>
  );

  const dayCell = (date: Date) => {
    const isCurrentMonth = date.getMonth() === visibleMonth.getMonth() && date.getFullYear() === visibleMonth.getFullYear();
    const isSelected =
      date.getFullYear() === selectedDate.getFullYear() &&
      date.getMonth() === selectedDate.getMonth() &&
      date.getDate() === selectedDate.getDate();
    const isDimmed = !isCurrentMonth || (DIM_SUNDAYS && date.getDay() === 0);
    const hasVisit = SHOW_VISIT_DOTS && hasVisits(date);
    const textColor = isSelected ? "#FFFFFF" : isDimmed ? MUTED_DAY : colors.ink;

    return (
      <Pressable key={date.getTime()} onPress={() => selectDate(date)} style={tw`flex-1 h-10 items-center justify-center`}>
        <View style={[tw`w-10 h-10 rounded-full items-center justify-center`, { backgroundColor: isSelected ? PRIMARY : "transparent" }]}>
          <AppText weight={isDimmed && !isSelected ? "medium" : "bold"} cls="text-sm" style={{ color: textColor }}>
            {`${date.getDate()}`}
          </AppText>
          {hasVisit && !isSelected ? <View style={[tw`mt-0.5 w-1 h-1 rounded-full`, { backgroundColor: PRIMARY }]} /> : null}
        </View>
      </Pressable>
    );
  };

  const rows: Date[][] = [];
  for (let r = 0; r < cells.length; r += 7) rows.push(cells.slice(r, r + 7));

  const listCard = (children: ReactNode, extra = "") => (
    <View style={tw`bg-white rounded-xl border border-line ${extra}`}>{children}</View>
  );

  const visitRow = (stop: RouteStop) => (
    <Pressable onPress={() => onVisitTap(stop)} style={({ pressed }) => [tw`px-[14px] py-3 flex-row items-stretch`, pressed && tw`bg-black/5`]}>
      <View style={tw`w-14 items-center justify-center`}>
        <AppText weight="bold" cls="text-base">
          {timeLabel(stop.visit.scheduledAt)}
        </AppText>
      </View>
      <View style={tw`w-3`} />
      {/* Time ar details er majhe vertical divider */}
      <View style={tw`w-px bg-line`} />
      <View style={tw`w-[14px]`} />
      <View style={tw`flex-1 justify-center`}>
        <AppText weight="bold" cls="text-[15px]">
          {visitCustomer(stop.visit)}
        </AppText>
        <AppText weight="semibold" cls="text-[13px] text-muted" numberOfLines={1}>
          {visitAddress(stop.visit)}
        </AppText>
        <View style={tw`h-0.5`} />
        <AppText weight="medium" cls="text-[11px] text-muted">
          {visitTitle(stop.visit)}
        </AppText>
      </View>
      <View style={tw`w-2`} />
      <View style={tw`justify-center`}>
        <FlutterIcon name="chevron-right" size={20} color={colors.ink} />
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <ScrollView
        contentContainerStyle={tw`px-4 pt-3 pb-[130px]`}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <AppText weight="bold" cls="text-[28px]">
          Schedule
        </AppText>
        <View style={tw`h-[14px]`} />

        {/* Month header */}
        <View style={tw`flex-row items-center justify-center`}>
          {navButton("chevron-left", previousMonth)}
          <View style={tw`w-[14px]`} />
          <AppText weight="bold" cls="text-[22px] text-primary">
            {`${MONTH_NAMES[visibleMonth.getMonth()]} ${visibleMonth.getFullYear()}`}
          </AppText>
          <View style={tw`w-[14px]`} />
          {navButton("chevron-right", nextMonth)}
        </View>
        <View style={tw`h-3`} />

        {/* Calendar card */}
        <View
          style={[
            tw`w-full bg-white rounded-[14px] border border-line pt-4 px-3 pb-[22px]`,
            { shadowColor: "#101828", shadowOpacity: 0.04, shadowRadius: 5, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
          ]}
        >
          <View style={tw`flex-row`}>
            {WEEKDAY_LABELS.map((label) => (
              <View key={label} style={tw`flex-1 items-center`}>
                <AppText weight="semibold" cls="text-[13px]">
                  {label}
                </AppText>
              </View>
            ))}
          </View>
          <View style={tw`h-[10px]`} />
          {rows.map((row, i) => (
            <View key={i} style={tw`flex-row pb-1.5`}>
              {row.map(dayCell)}
            </View>
          ))}
        </View>
        <View style={tw`h-5`} />

        {/* Selected date label */}
        <AppText weight="bold" cls="text-lg" style={{ color: NAVY }}>
          {`${WEEKDAY_NAMES[(selectedDate.getDay() + 6) % 7]}, ${MONTH_SHORT[selectedDate.getMonth()]} ${selectedDate.getDate()}`}
        </AppText>
        <View style={tw`h-[10px]`} />

        {calendar.error ? (
          <AppText weight="medium" cls="text-xs text-muted mb-2">
            {getErrorMessage(calendar.error)}
          </AppText>
        ) : null}

        {/* Visit list */}
        {listLoading || listError ? (
          listCard(
            <QueryState isLoading={listLoading} error={listError} onRetry={user ? route.refetch : refetchUser} cls="flex-none" />,
          )
        ) : items.length === 0 ? (
          listCard(
            <View style={tw`w-full p-6 items-center justify-center`}>
              <AppText weight="medium" cls="text-[13px] text-nav-muted">
                No visits scheduled
              </AppText>
            </View>,
          )
        ) : (
          listCard(
            items.map((stop, i) => (
              <Fragment key={stop.visit._id}>
                {visitRow(stop)}
                {i !== items.length - 1 ? <View style={tw`h-px bg-line`} /> : null}
              </Fragment>
            )),
            "overflow-hidden",
          )
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
