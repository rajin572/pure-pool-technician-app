import { Image } from "expo-image";
import { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetConversationsQuery, useStartOfficeConversationMutation } from "@/api/chatApi";
import type { Conversation } from "@/api/chatTypes";
import { AppText, fontFamily } from "@/components/ui/AppText";
import GradientButton from "@/components/ui/GradientButton";
import { getErrorMessage } from "@/lib/errors";
import { errorMsg } from "@/lib/toast";
import QueryState from "@/components/ui/QueryState";
import { useAuth } from "@/hooks/useAuth";
import { go } from "@/features/profile/nav";
import { assetUrl } from "@/lib/asset";
import tw, { colors } from "@/lib/tailwind";
import { FLUTTER_INPUT } from "@/lib/flutterText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import { initialOf, othersOf, rowTime } from "./utils";

/** Port of feature/chat/chat_screen.dart. Real conversations from `GET /conversations`; with none yet the technician starts the chat with the office (`POST /conversations`). */
export default function ChatScreen() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  // live: `notification:new` (new chat / new message) invalidates this list over the socket; no polling
  const { data, isLoading, error, refetch } = useGetConversationsQuery(undefined, { refetchOnMountOrArgChange: true });
  const conversations = data?.data;

  const items = useMemo(() => {
    const list = conversations ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (q === "") return list;
    return list.filter((c) => c.title.toLowerCase().includes(q) || c.participants.some((p) => p.name.toLowerCase().includes(q)));
  }, [conversations, searchQuery]);

  const [startChat, { isLoading: starting }] = useStartOfficeConversationMutation();
  const onStart = async () => {
    try {
      const res = await startChat().unwrap();
      go("/chat-details", { conversationId: res.data._id });
    } catch (e) {
      errorMsg("Could not start the chat", getErrorMessage(e));
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`px-4 pt-3`}>
        <AppText weight="bold" cls="text-[28px]">
          Chat
        </AppText>
      </View>
      <View style={tw`h-3`} />
      <View style={tw`px-4`}>
        <View style={tw`h-[46px] px-3 bg-white rounded-xl border border-line flex-row items-center`}>
          <FlutterIcon name="search" size={18} color={colors.muted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search Participants"
            placeholderTextColor={colors.muted}
            style={[FLUTTER_INPUT, [tw`flex-1 ml-2 py-0 text-sm text-ink`, { fontFamily: fontFamily(searchQuery ? "medium" : "regular") }]]}
          />
        </View>
      </View>
      <View style={tw`h-2`} />

      {!conversations ? (
        <QueryState isLoading={isLoading} error={error} onRetry={refetch} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(c) => c._id}
          contentContainerStyle={tw`px-4 pb-[130px] grow`}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          ItemSeparatorComponent={() => <View style={tw`h-px bg-line`} />}
          ListEmptyComponent={
            <View style={tw`flex-1 items-center justify-center px-6`}>
              {conversations.length === 0 ? (
                <>
                  <AppText cls="text-sm text-nav-muted text-center">No conversations yet.</AppText>
                  <View style={tw`h-4`} />
                  <View style={tw`w-full max-w-[240px]`}>
                    <GradientButton text="Message the office" onPress={onStart} disabled={starting} />
                  </View>
                </>
              ) : (
                <AppText cls="text-sm text-nav-muted text-center">No participants found</AppText>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <ChatRow c={item} meId={user?.id} onPress={() => go("/chat-details", { conversationId: item._id })} />
          )}
        />
      )}
    </SafeAreaView>
  );
}

function UnreadBadge({ count }: { count: number }) {
  const label = count > 99 ? "99+" : `${count}`;
  const isSingleDigit = label.length === 1;
  return (
    <View style={[tw`h-5 rounded-[10px] bg-[#33B4FD] items-center justify-center`, isSingleDigit ? tw`w-5` : tw`px-[7px]`]}>
      <AppText weight="semibold" cls="text-xs text-white" style={{ lineHeight: 12 }}>
        {label}
      </AppText>
    </View>
  );
}

function ChatRow({ c, meId, onPress }: { c: Conversation; meId?: string; onPress: () => void }) {
  const avatar = assetUrl(othersOf(c, meId)[0]?.avatarUrl);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [tw`py-[10px] flex-row items-center`, pressed && tw`bg-black/5`]}>
      {avatar ? (
        <Image source={{ uri: avatar }} style={tw`w-12 h-12 rounded-full bg-line`} contentFit="cover" />
      ) : (
        <View style={tw`w-12 h-12 rounded-full bg-line items-center justify-center`}>
          <AppText weight="bold" cls="text-base text-muted">
            {initialOf(c.title)}
          </AppText>
        </View>
      )}
      <View style={tw`w-3`} />
      <View style={tw`flex-1`}>
        <AppText weight="bold" cls="text-sm text-ink" numberOfLines={1}>
          {c.title}
        </AppText>
        <AppText weight="medium" cls="text-xs text-nav-muted mt-0.5" numberOfLines={1}>
          {c.lastMessage?.text ?? "No messages yet"}
        </AppText>
      </View>
      <View style={tw`w-2`} />
      <View style={tw`items-end`}>
        <AppText weight="medium" cls="text-[11px] text-placeholder">
          {rowTime(c.lastMessage?.at)}
        </AppText>
        <View style={tw`h-[6px]`} />
        {c.unreadCount > 0 ? <UnreadBadge count={c.unreadCount} /> : null}
      </View>
    </Pressable>
  );
}
