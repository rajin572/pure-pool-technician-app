import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useGetMessagesQuery,
  useLazyGetMessagesQuery,
  useMarkConversationReadMutation,
  useSendMessageMutation,
} from "@/api/chatApi";
import type { Conversation, ConversationMessage } from "@/api/chatTypes";
import { useUploadFilesMutation, uploadImages } from "@/api/uploadApi";
import { AppText, fontFamily } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import QueryState from "@/components/ui/QueryState";
import SvgIcon from "@/components/ui/SvgIcon";
import { ImagesLink } from "@/config/images";
import { useAuth } from "@/hooks/useAuth";
import { assetUrl } from "@/lib/asset";
import { getErrorMessage } from "@/lib/errors";
import tw, { colors } from "@/lib/tailwind";
import { errorMsg } from "@/lib/toast";
import { FLUTTER_INPUT_ML } from "@/lib/flutterText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import { useConversationRoom } from "./useConversationRoom";
import {
  dayLabel,
  DEFAULT_PHOTO_TEXT,
  hhmm,
  initialOf,
  MAX_ATTACHMENTS,
  MAX_MESSAGE_LENGTH,
  othersOf,
  senderIdOf,
  useAppActive,
} from "./utils";

const GREY = "#9CA3AF";
const GREEN = "#22C55E";
/** Flutter _gradient: topLeft -> bottomRight, [0xFF1668D6, 0xFF21B8E0] (reversed vs the brand gradient) */
const GRADIENT_PROPS = {
  colors: ["#1668D6", "#21B8E0"] as const,
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
};

/** A message the user sent that the server has not confirmed yet (or that failed). Kept until sent or discarded. */
interface PendingSend {
  localId: string;
  text: string;
  /** local image URIs, uploaded when the send runs */
  localUris: string[];
  status: "sending" | "failed";
  error?: string;
  createdAt: string;
}

/** One rendered row (a saved message or a pending send), newest first for the inverted list. */
interface Row {
  key: string;
  createdAt: string;
  isMe: boolean;
  isSystem: boolean;
  senderName?: string;
  text: string;
  images: string[];
  isRead: boolean;
  pending?: PendingSend;
}

/** Port of feature/chat/chat_details_screen.dart, wired to `/conversations/:id/messages` (live over Socket.IO). */
export default function ChatDetailsScreen() {
  const { conversationId } = useLocalSearchParams<{ conversationId?: string }>();
  const id = conversationId ?? "";
  const { user } = useAuth();
  const meId = user?.id;
  const focused = useIsFocused();
  const active = useAppActive();
  const live = focused && active;

  const [older, setOlder] = useState<ConversationMessage[]>([]);
  // socket room: new messages and read ticks arrive live while joined
  const { resyncs } = useConversationRoom({
    id,
    enabled: focused,
    onRead: (userId) =>
      setOlder((prev) => prev.map((m) => ((m.readBy ?? []).includes(userId) ? m : { ...m, readBy: [...(m.readBy ?? []), userId] }))),
  });

  const { data, isLoading, error, refetch } = useGetMessagesQuery(
    { id },
    { skip: !id, refetchOnMountOrArgChange: true },
  );
  // re-joined after a reconnect: reload to pick up what arrived meanwhile
  useEffect(() => {
    if (resyncs > 0) refetch();
  }, [resyncs, refetch]);
  const [loadOlder] = useLazyGetMessagesQuery();
  const [send] = useSendMessageMutation();
  const [markRead] = useMarkConversationReadMutation();
  const [uploadFiles] = useUploadFilesMutation();

  const [olderHasMore, setOlderHasMore] = useState<boolean | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [pending, setPending] = useState<PendingSend[]>([]);
  const [draft, setDraft] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const uploadedRef = useRef(new Map<string, string[]>());

  const conversation: Conversation | undefined = data?.meta?.conversation;

  // saved messages: latest page + older pages, deduped by _id (polling/socket/POST can all deliver the same row), newest first
  const messages = useMemo(() => {
    const byId = new Map<string, ConversationMessage>();
    for (const m of older) byId.set(m._id, m);
    for (const m of data?.data ?? []) byId.set(m._id, m);
    return [...byId.values()].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [older, data]);

  const nameById = useMemo(() => new Map((conversation?.participants ?? []).map((p) => [p._id, p.name])), [conversation]);
  const isGroup = conversation?.kind === "GROUP";

  const rows = useMemo<Row[]>(() => {
    const sent = messages.map<Row>((m) => {
      const sender = senderIdOf(m);
      const images = (m.attachments ?? []).map((a) => assetUrl(a)).filter((u): u is string => !!u);
      return {
        key: m._id,
        createdAt: m.createdAt,
        isMe: !!meId && sender === meId,
        isSystem: m.source === "SYSTEM",
        senderName: sender ? (nameById.get(sender) ?? (typeof m.senderId === "object" ? m.senderId?.name : undefined)) : undefined,
        text: images.length > 0 && m.text === DEFAULT_PHOTO_TEXT ? "" : m.text,
        images,
        isRead: (m.readBy ?? []).some((r) => r !== meId),
      };
    });
    const queued = [...pending].reverse().map<Row>((p) => ({
      key: p.localId,
      createdAt: p.createdAt,
      isMe: true,
      isSystem: false,
      text: p.localUris.length > 0 && p.text === DEFAULT_PHOTO_TEXT ? "" : p.text,
      images: p.localUris,
      isRead: false,
      pending: p,
    }));
    return [...queued, ...sent];
  }, [messages, pending, meId, nameById]);

  // mark as read when the chat opens and whenever a new message from someone else arrives while it is open
  const newestUnread = messages.find((m) => !!meId && senderIdOf(m) !== meId && !(m.readBy ?? []).includes(meId))?._id;
  const markedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!id || !meId || !data) return;
    const key = newestUnread ?? "opened";
    if (markedRef.current === key) return;
    markedRef.current = key;
    markRead({ id })
      .unwrap()
      .catch(() => {
        markedRef.current = null; // try again on the next message or poll
      });
  }, [id, meId, data, newestUnread, markRead]);

  // back from the background / another screen: reload at once instead of waiting for the next poll
  const wasLive = useRef(live);
  useEffect(() => {
    if (live && !wasLive.current && id) refetch();
    wasLive.current = live;
  }, [live, id, refetch]);

  const hasMoreOlder = olderHasMore ?? data?.meta?.hasMore ?? false;
  const onEndReached = useCallback(async () => {
    const oldest = messages[messages.length - 1];
    if (!hasMoreOlder || loadingOlder || !oldest) return;
    setLoadingOlder(true);
    try {
      const res = await loadOlder({ id, before: oldest.createdAt }).unwrap();
      setOlder((prev) => [...prev, ...res.data]);
      setOlderHasMore(res.meta.hasMore);
    } catch (e) {
      errorMsg("Could not load older messages", getErrorMessage(e));
    } finally {
      setLoadingOlder(false);
    }
  }, [messages, hasMoreOlder, loadingOlder, loadOlder, id]);

  const patchPending = (localId: string, patch: Partial<PendingSend>) =>
    setPending((prev) => prev.map((p) => (p.localId === localId ? { ...p, ...patch } : p)));

  /** upload the photos (once), then POST the message; on failure the bubble stays with Retry / Discard */
  const run = async (p: PendingSend) => {
    patchPending(p.localId, { status: "sending", error: undefined });
    try {
      let urls = uploadedRef.current.get(p.localId);
      if (!urls) {
        urls = await uploadImages(uploadFiles, p.localUris, "chat");
        uploadedRef.current.set(p.localId, urls);
      }
      await send({ id, text: p.text, attachments: urls.length > 0 ? urls : undefined }).unwrap();
      uploadedRef.current.delete(p.localId);
      setPending((prev) => prev.filter((x) => x.localId !== p.localId));
    } catch (e) {
      patchPending(p.localId, { status: "failed", error: getErrorMessage(e, "Could not send the message.") });
    }
  };

  const sendMessage = () => {
    const typed = draft.trim();
    if (!id || (typed === "" && photos.length === 0)) return;
    const p: PendingSend = {
      localId: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: typed === "" ? DEFAULT_PHOTO_TEXT : typed,
      localUris: photos,
      status: "sending",
      createdAt: new Date().toISOString(),
    };
    setPending((prev) => [...prev, p]);
    setDraft("");
    setPhotos([]);
    run(p);
  };

  const discard = (localId: string) => {
    uploadedRef.current.delete(localId);
    setPending((prev) => prev.filter((x) => x.localId !== localId));
  };

  const onAttach = async () => {
    const room = MAX_ATTACHMENTS - photos.length;
    if (room <= 0) {
      errorMsg("Too many photos", `You can attach up to ${MAX_ATTACHMENTS} photos.`);
      return;
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.8,
        allowsMultipleSelection: true,
        selectionLimit: room,
      });
      if (!result.canceled) setPhotos((prev) => [...prev, ...result.assets.map((a) => a.uri)].slice(0, MAX_ATTACHMENTS));
    } catch (e) {
      errorMsg("Could not open photos", getErrorMessage(e));
    }
  };

  const closed = conversation?.status === "CLOSED";

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <KeyboardAvoidingView style={tw`flex-1`} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Header conversation={conversation} meId={meId} />
        <View style={tw`h-px bg-line`} />
        {!data ? (
          <QueryState isLoading={isLoading || !id} error={error} onRetry={refetch} />
        ) : (
          <FlatList
            style={tw`flex-1`}
            inverted
            data={rows}
            keyExtractor={(r) => r.key}
            contentContainerStyle={tw`pt-3 px-4 pb-2 grow`}
            onEndReachedThreshold={0.3}
            onEndReached={onEndReached}
            keyboardShouldPersistTaps="handled"
            ListFooterComponent={loadingOlder ? <ActivityIndicator color={colors.primary} style={tw`py-3`} /> : null}
            ListEmptyComponent={
              <View style={[tw`flex-1 items-center justify-center px-6`, { transform: [{ scaleY: -1 }] }]}>
                <AppText cls="text-sm text-nav-muted text-center">No messages yet. Say hello.</AppText>
              </View>
            }
            renderItem={({ item, index }) => {
              const prev = rows[index + 1]; // the next older row (the list is inverted)
              const showDate = !prev || dayLabel(prev.createdAt) !== dayLabel(item.createdAt);
              return (
                <Fragment>
                  {showDate ? <DateSeparator label={dayLabel(item.createdAt)} /> : null}
                  <MessageBubble
                    row={item}
                    showSender={isGroup && !item.isMe && !item.isSystem}
                    onRetry={item.pending ? () => run(item.pending as PendingSend) : undefined}
                    onDiscard={item.pending ? () => discard(item.key) : undefined}
                  />
                </Fragment>
              );
            }}
          />
        )}
        <View style={tw`border-t border-line px-4 pt-3 pb-4`}>
          {closed ? (
            <AppText cls="text-sm text-nav-muted text-center py-2">This conversation is closed.</AppText>
          ) : (
            <InputBar
              value={draft}
              onChange={setDraft}
              photos={photos}
              onRemovePhoto={(uri) => setPhotos((prev) => prev.filter((u) => u !== uri))}
              onAttach={onAttach}
              onSend={sendMessage}
              disabled={!data || (draft.trim() === "" && photos.length === 0)}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Header({ conversation, meId }: { conversation?: Conversation; meId?: string }) {
  const others = conversation ? othersOf(conversation, meId) : [];
  const title = conversation ? conversation.name || others.map((p) => p.name).join(", ") || "Conversation" : "";
  const avatar = conversation?.kind === "GROUP" ? undefined : assetUrl(others[0]?.avatarUrl);
  return (
    <View style={tw`px-4 pt-3 pb-3 flex-row items-center`}>
      <Pressable onPress={() => router.back()} hitSlop={8}>
        <GradientView {...GRADIENT_PROPS} cls="w-9 h-9 rounded-full items-center justify-center">
          <FlutterIcon name="chevron-left" size={22} color="#FFFFFF" />
        </GradientView>
      </Pressable>
      <View style={tw`w-[10px]`} />
      {avatar ? (
        <Image source={{ uri: avatar }} style={tw`w-10 h-10 rounded-full bg-line`} contentFit="cover" />
      ) : (
        <View style={tw`w-10 h-10 rounded-full bg-line items-center justify-center`}>
          <AppText weight="bold" cls="text-sm text-muted">
            {initialOf(title)}
          </AppText>
        </View>
      )}
      <View style={tw`w-[10px]`} />
      <View style={tw`flex-1`}>
        <AppText weight="bold" cls="text-[15px] text-ink" numberOfLines={1}>
          {title}
        </AppText>
      </View>
    </View>
  );
}

function DateSeparator({ label }: { label: string }) {
  const isToday = label.trim().toLowerCase() === "today";
  if (!isToday) {
    return (
      <View style={tw`py-[14px] items-center`}>
        <AppText weight="semibold" cls="text-xs" style={{ color: GREY }}>
          {label}
        </AppText>
      </View>
    );
  }
  // "Today" => ───── Today ─────
  return (
    <View style={tw`py-[14px] flex-row items-center`}>
      <View style={tw`flex-1 h-px bg-line`} />
      <View style={tw`px-3`}>
        <AppText weight="semibold" cls="text-xs text-ink">
          {label}
        </AppText>
      </View>
      <View style={tw`flex-1 h-px bg-line`} />
    </View>
  );
}

function TimeRow({ time, color }: { time: string; color: string }) {
  return (
    <View style={tw`flex-row items-center`}>
      <AppText weight="medium" cls="text-[11px]" style={{ color }}>
        {time}
      </AppText>
      <View style={tw`w-1`} />
      <FlutterIcon name="done-all" size={14} color={color} />
    </View>
  );
}

function MessageBubble({
  row,
  showSender,
  onRetry,
  onDiscard,
}: {
  row: Row;
  showSender: boolean;
  onRetry?: () => void;
  onDiscard?: () => void;
}) {
  if (row.isSystem) {
    return (
      <View style={tw`pb-[14px] px-2 items-center`}>
        <AppText weight="medium" cls="text-xs text-center" style={{ color: GREY }}>
          {row.text}
        </AppText>
      </View>
    );
  }
  const time = hhmm(row.createdAt);
  const hasText = row.text !== "";
  const p = row.pending;
  return (
    <View style={tw`pb-[14px]`}>
      {showSender && row.senderName ? (
        <AppText weight="semibold" cls="text-[11px] pb-1 pl-1" style={{ color: GREY }}>
          {row.senderName}
        </AppText>
      ) : null}
      <View style={row.isMe ? tw`items-end` : tw`items-start`}>
        {row.images.map((uri, i) => (
          <View key={`${uri}-${i}`} style={[tw`w-full`, i > 0 ? tw`mt-1` : null]}>
            <ImageBubble uri={uri} time={time} showTime={!hasText && i === row.images.length - 1} />
          </View>
        ))}
        {hasText ? (
          <View style={[tw`w-full`, row.images.length > 0 ? tw`mt-1` : null]}>
            <TextBubble text={row.text} time={time} isMe={row.isMe} />
          </View>
        ) : null}
      </View>
      {row.isMe ? (
        <View style={tw`mt-[6px] items-end`}>
          {p ? (
            p.status === "sending" ? (
              <AppText weight="semibold" cls="text-[11px]" style={{ color: GREY }}>
                Sending...
              </AppText>
            ) : (
              <View style={tw`items-end`}>
                <AppText weight="semibold" cls="text-[11px] text-danger text-right" numberOfLines={3}>
                  {p.error ?? "Could not send the message."}
                </AppText>
                <View style={tw`flex-row mt-1`}>
                  <Pressable onPress={onRetry} hitSlop={8}>
                    <AppText weight="bold" cls="text-xs text-primary">
                      Retry
                    </AppText>
                  </Pressable>
                  <View style={tw`w-4`} />
                  <Pressable onPress={onDiscard} hitSlop={8}>
                    <AppText weight="bold" cls="text-xs text-muted">
                      Discard
                    </AppText>
                  </Pressable>
                </View>
              </View>
            )
          ) : (
            <View style={tw`flex-row items-center`}>
              <FlutterIcon name="done-all" size={14} color={row.isRead ? GREEN : GREY} />
              <View style={tw`w-1`} />
              <AppText weight="semibold" cls="text-[11px]" style={{ color: row.isRead ? GREEN : GREY }}>
                {row.isRead ? "Seen" : "Sent"}
              </AppText>
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

function TextBubble({ text, time, isMe }: { text: string; time: string; isMe: boolean }) {
  const inner = (
    <>
      <AppText weight="medium" cls="text-sm self-start" style={{ lineHeight: 19.6, color: isMe ? "#FFFFFF" : "#313233" }}>
        {text}
      </AppText>
      <View style={tw`h-[6px]`} />
      <TimeRow time={time} color={isMe ? "rgba(255,255,255,0.7)" : GREY} />
    </>
  );
  // Flutter's Align children make the bubble fill the available width
  if (isMe) {
    return (
      <GradientView {...GRADIENT_PROPS} cls="w-full px-[14px] py-3 rounded-xl items-end">
        {inner}
      </GradientView>
    );
  }
  return <View style={tw`w-full px-[14px] py-3 bg-white rounded-xl border border-line items-end`}>{inner}</View>;
}

function ImageBubble({ uri, time, showTime }: { uri: string; time: string; showTime: boolean }) {
  return (
    <View style={tw`w-full p-1 bg-white rounded-xl border border-line`}>
      <View style={tw`rounded-lg overflow-hidden`}>
        <Image source={{ uri }} style={tw`w-full h-[165px] bg-line`} contentFit="cover" />
      </View>
      {showTime ? (
        <View style={tw`pt-[10px] pr-[10px] pb-2 items-end`}>
          <TimeRow time={time} color={GREY} />
        </View>
      ) : null}
    </View>
  );
}

function InputBar({
  value,
  onChange,
  photos,
  onRemovePhoto,
  onAttach,
  onSend,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  photos: string[];
  onRemovePhoto: (uri: string) => void;
  onAttach: () => void;
  onSend: () => void;
  disabled: boolean;
}) {
  return (
    <View
      style={[
        tw`p-3 bg-white rounded-3xl border border-line`,
        { shadowColor: "#101828", shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
      ]}
    >
      {photos.length > 0 ? (
        <View style={tw`flex-row flex-wrap pb-2`}>
          {photos.map((uri) => (
            <View key={uri} style={tw`mr-2 mb-1`}>
              <Image source={{ uri }} style={tw`w-14 h-14 rounded-lg bg-line`} contentFit="cover" />
              <Pressable
                onPress={() => onRemovePhoto(uri)}
                hitSlop={6}
                style={tw`absolute -top-1 -right-1 w-5 h-5 rounded-full bg-ink items-center justify-center`}
              >
                <FlutterIcon name="close" size={12} color="#FFFFFF" />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      <View style={tw`flex-row items-start`}>
        <Pressable onPress={onAttach} style={tw`pt-0.5`}>
          <SvgIcon source={ImagesLink.attachicon} size={24} />
        </Pressable>
        <View style={tw`w-[6px]`} />
        <TextInput
          value={value}
          onChangeText={onChange}
          multiline
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder="Send a message..."
          placeholderTextColor={colors.muted}
          textAlignVertical="top"
          // minLines 2 / maxLines 4, contentPadding top 3
          style={[FLUTTER_INPUT_ML, [
            // TextField(minLines 2, maxLines 4): 14px text inherits bodyLarge height 1.5 -> 21px lines, + 3px top padding
            tw`flex-1 p-0 pt-[3px] text-sm text-ink min-h-[45px] max-h-[87px]`,
            { fontFamily: fontFamily(value ? "medium" : "regular"), lineHeight: 21 },
          ]]}
        />
      </View>
      <View style={tw`h-2`} />
      <View style={tw`items-end`}>
        <Pressable onPress={onSend} disabled={disabled} style={disabled ? tw`opacity-50` : undefined}>
          <GradientView {...GRADIENT_PROPS} cls="h-[38px] px-4 rounded-[18px] flex-row items-center">
            <AppText weight="bold" cls="text-sm text-white">
              Send
            </AppText>
            <View style={tw`w-[6px]`} />
            <SvgIcon source={ImagesLink.sendIcon} height={20} width={20} />
          </GradientView>
        </Pressable>
      </View>
    </View>
  );
}
