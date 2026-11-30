import { Fragment, useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from "react-native";
import {
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "@/api/notificationApi";
import type { NotificationItem } from "@/api/types";
import { AppText } from "@/components/ui/AppText";
import QueryState from "@/components/ui/QueryState";
import SubScreen from "@/features/profile/components/SubScreen";
import { getErrorMessage } from "@/lib/errors";
import { timeAgo } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import { errorMsg } from "@/lib/toast";

const PAGE_SIZE = 20;

/**
 * Notifications list, opened from the Home bell (new screen, owner decision 2026-11-30; built from the Home / My Works
 * list-card style). Tap = mark as read. Rows have no deep link yet: Service details is wired with task 09.
 */
export default function NotificationsScreen() {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<NotificationItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const { data, isLoading, isFetching, error, refetch } = useGetNotificationsQuery(
    { page, limit: PAGE_SIZE },
    { refetchOnMountOrArgChange: true },
  );
  const [markRead] = useMarkNotificationReadMutation();
  const [markAll, { isLoading: markingAll }] = useMarkAllNotificationsReadMutation();

  // accumulate pages (adjusted while rendering, as React recommends); a refetch replaces rows by id, newest first
  const [seen, setSeen] = useState(data);
  if (data !== seen) {
    setSeen(data);
    if (data) {
      const byId = new Map(rows.map((r) => [r._id, r]));
      data.data.forEach((r) => byId.set(r._id, r));
      setRows([...byId.values()].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)));
    }
  }

  const total = data?.meta?.total ?? rows.length;
  const unread = data?.meta?.unread ?? 0;
  const hasMore = rows.length < total;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (page === 1) await refetch();
      else setPage(1); // the page-1 query refetches on arg change
    } finally {
      setRefreshing(false);
    }
  }, [page, refetch]);

  const onTap = async (n: NotificationItem) => {
    if (n.readAt) return;
    try {
      await markRead({ id: n._id }).unwrap();
      setRows((r) => r.map((x) => (x._id === n._id ? { ...x, readAt: new Date().toISOString() } : x)));
    } catch (e) {
      errorMsg("Error", getErrorMessage(e));
    }
  };

  const onMarkAll = async () => {
    try {
      await markAll().unwrap();
      const now = new Date().toISOString();
      setRows((r) => r.map((x) => (x.readAt ? x : { ...x, readAt: now })));
    } catch (e) {
      errorMsg("Error", getErrorMessage(e));
    }
  };

  return (
    <SubScreen title="Notifications">
      {rows.length === 0 ? (
        <QueryState
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          isEmpty={!isLoading && !error}
          emptyText="No notifications yet."
        />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(n) => n._id}
          contentContainerStyle={tw`px-4 pt-3 pb-6`}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (hasMore && !isFetching) setPage((p) => p + 1);
          }}
          ListHeaderComponent={
            unread > 0 ? (
              <Pressable disabled={markingAll} onPress={onMarkAll} style={tw`self-end pb-2`}>
                <AppText weight="bold" cls="text-sm text-primary">
                  Mark all as read
                </AppText>
              </Pressable>
            ) : null
          }
          ListFooterComponent={isFetching ? <ActivityIndicator color={colors.primary} style={tw`py-4`} /> : null}
          renderItem={({ item, index }) => (
            <Fragment>
              <Pressable
                onPress={() => onTap(item)}
                style={({ pressed }) => [
                  tw`px-3 py-3 flex-row items-center bg-white border-x border-line`,
                  index === 0 && tw`rounded-t-[14px] border-t`,
                  index === rows.length - 1 && tw`rounded-b-[14px] border-b`,
                  pressed && tw`bg-black/5`,
                ]}
              >
                <View style={tw`w-3 items-start`}>{item.readAt ? null : <View style={tw`w-2 h-2 rounded-full bg-primary`} />}</View>
                <View style={tw`flex-1`}>
                  <AppText weight="bold" cls="text-sm text-ink">
                    {item.title}
                  </AppText>
                  {item.body ? (
                    <AppText weight="medium" cls="text-xs text-muted mt-0.5" numberOfLines={3}>
                      {item.body}
                    </AppText>
                  ) : null}
                  <AppText cls="text-[11px] text-placeholder mt-1">{timeAgo(item.createdAt)}</AppText>
                </View>
              </Pressable>
              {index !== rows.length - 1 ? (
                <View style={tw`bg-white border-x border-line`}>
                  <View style={tw`h-px bg-line`} />
                </View>
              ) : null}
            </Fragment>
          )}
        />
      )}
    </SubScreen>
  );
}
