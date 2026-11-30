import { useFocusEffect } from "expo-router";
import { Fragment, useCallback, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetUnreadCountQuery } from "@/api/notificationApi";
import { useGetTechnicianHomeQuery } from "@/api/technicianApi";
import type { HomeVisit } from "@/api/types";
import { AppText } from "@/components/ui/AppText";
import QueryState from "@/components/ui/QueryState";
import { GradientView } from "@/components/ui/Gradient";
import SvgIcon from "@/components/ui/SvgIcon";
import { ImagesLink } from "@/config/images";
import { go } from "@/features/profile/nav";
import { assetUrl } from "@/lib/asset";
import tw, { colors } from "@/lib/tailwind";
import NetImage from "./NetImage";
import { dateLabel, greeting, shortDateLabel, timeLabel, visitAddress, visitCustomer, visitTitle } from "./visit";
import FlutterIcon from "@/components/ui/FlutterIcon";

const GREEN = "#16C060";

const isDone = (v: HomeVisit) => v.status === "SUBMITTED" || v.status === "COMPLETED";

/** Port of feature/homepage/home_screen.dart + HomeController (data: GET /technician/home) */
export default function HomeScreen() {
  const { data, isLoading, error, refetch } = useGetTechnicianHomeQuery();
  const { data: unreadData } = useGetUnreadCountQuery();
  const [isCompletedExpanded, setIsCompletedExpanded] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const home = data?.data;
  const hasUnread = (unreadData?.data.unread ?? 0) > 0;

  // the tab stays mounted: reload the day whenever it comes back into focus (not on the first focus)
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) firstFocus.current = false;
      else refetch();
    }, [refetch]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  };

  // Service details is wired in task 09; from here it only needs the real visit id
  const onCurrentJobTap = (v: HomeVisit) => go("/(main)/service-details", { jobId: v._id, status: "inProgress" });
  const onVisitTap = (v: HomeVisit) => go("/(main)/service-details", { jobId: v._id, status: isDone(v) ? "completed" : "upcoming" });
  const onNotificationTap = () => go("/(main)/notifications");

  const sectionTitle = (text: string) => (
    <AppText weight="bold" cls="text-base text-primary">
      {text}
    </AppText>
  );

  const visitRow = (v: HomeVisit) => {
    const done = isDone(v);
    const timeColor = done ? GREEN : "#1B1C1C";
    return (
      <Pressable onPress={() => onVisitTap(v)} style={({ pressed }) => [tw`px-3 py-[14px] flex-row items-center`, pressed && tw`bg-black/5`]}>
        <View style={tw`w-14 items-center`}>
          <AppText weight="bold" cls="text-base" style={{ color: timeColor }}>
            {timeLabel(v.scheduledAt)}
          </AppText>
          {done ? (
            <AppText weight="medium" cls="text-[11px]" style={{ color: timeColor }}>
              {shortDateLabel(v.scheduledAt)}
            </AppText>
          ) : null}
        </View>
        <View style={tw`w-px h-11 mx-3 bg-line`} />
        <View style={tw`flex-1`}>
          <AppText weight="bold" cls="text-sm" numberOfLines={1}>
            {visitCustomer(v)}
          </AppText>
          <AppText weight="medium" cls="text-xs text-muted mt-0.5" numberOfLines={1}>
            {visitAddress(v)}
          </AppText>
          <AppText cls="text-[11px] text-muted mt-0.5" numberOfLines={1}>
            {visitTitle(v)}
          </AppText>
        </View>
        <FlutterIcon name="chevron-right" size={20} color={colors.ink} />
      </Pressable>
    );
  };

  const visitList = (items: HomeVisit[]) => (
    <View style={tw`bg-white rounded-[14px] border border-line overflow-hidden`}>
      {items.map((v, i) => (
        <Fragment key={v._id}>
          {visitRow(v)}
          {i !== items.length - 1 ? <View style={tw`h-px bg-line`} /> : null}
        </Fragment>
      ))}
    </View>
  );

  const current = home?.inProgress ?? null;
  const currentPhoto = assetUrl(current?.poolId?.photos?.[0]);

  return (
    <SafeAreaView edges={["top"]} style={tw`flex-1 bg-screen`}>
      <ScrollView
        contentContainerStyle={tw`px-4 pt-4 pb-6`}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* Header */}
        <View style={tw`flex-row items-center`}>
          <View style={tw`flex-1`}>
            {home ? (
              <>
                <AppText weight="medium" cls="text-xs text-muted">
                  {dateLabel(home.date)}
                </AppText>
                <AppText weight="bold" cls="text-xl mt-0.5">
                  {home.greetingName ? `${greeting()}, ${home.greetingName}` : greeting()}
                </AppText>
              </>
            ) : null}
          </View>
          <Pressable onPress={onNotificationTap}>
            <GradientView cls="w-10 h-10 rounded-full p-2" start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <SvgIcon source={ImagesLink.notification} size={24} tintColor="#FFFFFF" />
            </GradientView>
            {hasUnread ? <View style={tw`absolute top-0 right-px w-2 h-2 rounded-full bg-[#F44336]`} /> : null}
          </Pressable>
        </View>

        <View style={tw`h-4`} />

        {!home ? <QueryState isLoading={isLoading} error={error} onRetry={refetch} cls="flex-none" /> : null}
        {home && home.counts.total === 0 ? <QueryState isEmpty emptyText="No visits scheduled for today." cls="flex-none" /> : null}

        {/* Current job (IN PROGRESS / EN ROUTE) */}
        {current ? (
          <Pressable
            onPress={() => onCurrentJobTap(current)}
            style={[
              tw`w-full p-[10px] bg-white rounded-2xl border border-line`,
              { shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
            ]}
          >
            <View style={tw`pt-0.5 px-0.5`}>
              <AppText weight="bold" cls="text-[11px]" style={{ letterSpacing: 0.4 }}>
                {current.status === "EN_ROUTE" ? "EN ROUTE" : "IN PROGRESS"}
              </AppText>
              <AppText weight="bold" cls="text-base mt-1.5" style={{ lineHeight: 16 * 1.35 }}>
                {visitAddress(current)}
              </AppText>
            </View>
            <View style={tw`h-[10px]`} />
            {currentPhoto ? <NetImage uri={currentPhoto} height={144} radius={8} /> : <View style={tw`w-full h-[144px] rounded-lg bg-line`} />}
          </Pressable>
        ) : null}

        <View style={tw`h-5`} />

        {/* Up next */}
        {home && home.upNext.length > 0 ? (
          <View>
            {sectionTitle("Up Next")}
            <View style={tw`h-2`} />
            {visitList(home.upNext)}
          </View>
        ) : null}

        <View style={tw`h-5`} />

        {/* Completed (collapsible) */}
        {home && home.completed.length > 0 ? (
          <View>
            <Pressable onPress={() => setIsCompletedExpanded((v) => !v)} style={tw`flex-row items-center justify-between`}>
              {sectionTitle("Completed")}
              <FlutterIcon name={isCompletedExpanded ? "keyboard-arrow-up" : "keyboard-arrow-down"} size={20} color={colors.ink} />
            </Pressable>
            {isCompletedExpanded ? (
              <>
                <View style={tw`h-2`} />
                {visitList(home.completed)}
              </>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
