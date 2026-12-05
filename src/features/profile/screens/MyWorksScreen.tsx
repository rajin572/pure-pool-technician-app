import { useFocusEffect } from "expo-router";
import { Fragment, useCallback, useRef, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { HomeVisit } from "@/api/types";
import { useLazyGetVisitsQuery } from "@/api/visitsApi";
import { AppText } from "@/components/ui/AppText";
import QueryState from "@/components/ui/QueryState";
import SpinLoader from "@/components/ui/SpinLoader";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { shortDateLabel, timeLabel, visitAddress, visitCustomer, visitTitle } from "@/features/home/visit";
import { go } from "@/features/profile/nav";
import tw, { colors } from "@/lib/tailwind";
import FlutterIcon from "@/components/ui/FlutterIcon";

const PAGE_SIZE = 20;

/** Port of screen/my_works_screen.dart + MyWorksController (data: GET /visits?status=SUBMITTED,COMPLETED, newest first, paginated) */
export default function MyWorksScreen() {
  const [load] = useLazyGetVisitsQuery();
  const [works, setWorks] = useState<HomeVisit[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const busy = useRef(false);

  /** page 1 replaces the list, later pages are appended */
  const fetchPage = useCallback(
    async (page: number) => {
      if (busy.current) return;
      busy.current = true;
      try {
        const res = await load({ status: "SUBMITTED,COMPLETED", page, limit: PAGE_SIZE, sort: "desc" }).unwrap();
        setError(null);
        setTotal(res.meta?.total ?? res.data.length);
        setWorks((prev) => (page === 1 ? res.data : [...prev, ...res.data.filter((v) => !prev.some((p) => p._id === v._id))]));
      } catch (e) {
        if (page === 1) setWorks([]);
        setError(e);
      } finally {
        busy.current = false;
      }
    },
    [load],
  );

  // reload when the screen opens or comes back (a visit may have been submitted or approved meanwhile)
  useFocusEffect(
    useCallback(() => {
      fetchPage(1).finally(() => setIsLoading(false));
    }, [fetchPage]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchPage(1);
    } finally {
      setRefreshing(false);
    }
  };

  const loadMore = async (force = false) => {
    if ((error && !force) || busy.current || works.length === 0 || works.length >= total) return;
    setIsLoadingMore(true);
    try {
      await fetchPage(Math.floor(works.length / PAGE_SIZE) + 1);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const openWork = (item: HomeVisit) => go("/(main)/service-details", { jobId: item._id, status: "completed" });

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`px-4 pt-3`}>
        <ScreenHeader title="My Works" />
      </View>

      {isLoading && works.length === 0 ? (
        <View style={tw`flex-1 items-center justify-center`}>
          <SpinLoader />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={tw`px-4 pt-4 pb-6 grow`}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          onScroll={({ nativeEvent: n }) => {
            if (n.layoutMeasurement.height + n.contentOffset.y >= n.contentSize.height - 160) loadMore();
          }}
          scrollEventThrottle={200}
        >
          {works.length === 0 ? (
            <QueryState error={error} onRetry={() => fetchPage(1)} isEmpty={!error} emptyText="No works found" />
          ) : (
            <>
              <View style={tw`bg-white rounded-xl border border-line overflow-hidden`}>
                {works.map((item, i) => (
                  <Fragment key={item._id}>
                    <Pressable
                      onPress={() => openWork(item)}
                      style={({ pressed }) => [tw`px-3 py-3 flex-row items-center`, pressed && tw`bg-black/5`]}
                    >
                      <View style={tw`w-14 items-center`}>
                        <AppText weight="bold" cls="text-base text-[#16C060]">
                          {timeLabel(item.scheduledAt)}
                        </AppText>
                        <AppText cls="text-xs text-[#16C060] mt-0.5">{shortDateLabel(item.scheduledAt)}</AppText>
                      </View>
                      <View style={tw`w-px h-11 mx-3 bg-line`} />
                      <View style={tw`flex-1`}>
                        <AppText weight="bold" cls="text-[15px] text-[#111827]" numberOfLines={1}>
                          {visitCustomer(item)}
                        </AppText>
                        <AppText weight="medium" cls="text-[13px] text-[#4B5563] mt-0.5" numberOfLines={1}>
                          {visitAddress(item)}
                        </AppText>
                        <AppText cls="text-xs text-[#4B5563] mt-0.5" numberOfLines={1}>
                          {visitTitle(item)}
                        </AppText>
                      </View>
                      <FlutterIcon name="chevron-right" size={20} color="#111827" />
                    </Pressable>
                    {i !== works.length - 1 ? <View style={tw`h-px bg-line`} /> : null}
                  </Fragment>
                ))}
              </View>
              {isLoadingMore ? <ActivityIndicator style={tw`mt-4`} color={colors.primary} /> : null}
              {error ? <QueryState error={error} onRetry={() => loadMore(true)} cls="flex-none" /> : null}
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
