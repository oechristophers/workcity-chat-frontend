"use client";
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { chatApi } from "@/lib/chat";
import { useSocket } from "@/hooks/useSocket";
import { useAuth } from "@/hooks/useAuth";
import { uploadFiles, UploadedFile } from "@/lib/files";

export interface ChatConversation {
  id: string;
  name: string;
  lastMessage?: { content?: string; createdAt: string };
  unreadCount?: number;
  avatar?: string;
  otherUserId?: string;
}
export interface ChatMessage {
  id: string;
  content?: string;
  sender: { id: string; name: string };
  createdAt: string;
  conversationId: string;
  status?: "pending" | "sent" | "read" | "error";
  attachments?: any[];
  readBy?: string[]; // userIds that have read this message
}

interface ChatContextValue {
  conversations: ChatConversation[];
  loadingConversations: boolean;
  refreshConversations: () => Promise<void>;
  updateUnread: (conversationId: string, unread: number) => void;
  online: Record<string, boolean>;
  activeConversationId?: string;
  setActiveConversation: (id?: string) => void;
  messages: ChatMessage[];
  loadingMessages: boolean;
  loadingOlder: boolean;
  hasMore: boolean;
  participants: any[];
  isGroup: boolean;
  typingUsers: Record<string, number>;
  readBy: Record<string, boolean>;
  sendMessage: (
    conversationId: string,
    content: string,
    attachments?: any[]
  ) => Promise<ChatMessage | undefined>;
  /** Optimistic media sending that accepts raw File objects */
  sendMessageWithUploads: (
    conversationId: string,
    content: string,
    files: File[]
  ) => Promise<ChatMessage | undefined>;
  loadOlderMessages: (conversationId: string) => Promise<void>;
  indicateTyping: (conversationId: string, typing?: boolean) => void;
  markRead: (conversationId: string) => void;
  reconnecting: boolean;
}

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user } = useAuth();
  const { socket, reconnecting } = useSocket();
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [online, setOnline] = useState<Record<string, boolean>>({});
  const [activeConversationId, setActiveConversationId] = useState<
    string | undefined
  >();
  const [messagesByConversation, setMessagesByConversation] = useState<
    Record<string, ChatMessage[]>
  >({});
  const [participantsByConversation, setParticipantsByConversation] = useState<
    Record<string, any[]>
  >({});
  const [loadingMessagesMap, setLoadingMessagesMap] = useState<
    Record<string, boolean>
  >({});
  const [typingByConversation, setTypingByConversation] = useState<
    Record<string, Record<string, number>>
  >({});
  const [readByConversation, setReadByConversation] = useState<
    Record<string, Record<string, boolean>>
  >({});
  const [pagesLoaded, setPagesLoaded] = useState<Record<string, number>>({});
  const [hasMoreMap, setHasMoreMap] = useState<Record<string, boolean>>({});
  const [loadingOlderMap, setLoadingOlderMap] = useState<
    Record<string, boolean>
  >({});

  const mapConversations = useCallback(
    (raw: any[]): ChatConversation[] =>
      raw.map((c: any) => {
        const participants = c.participantsDetails || c.participants || [];
        const cleaned = participants.filter(Boolean);
        const others = user
          ? cleaned.filter((p: any) => (p._id || p.id || p) !== user._id)
          : cleaned;
        let displayName: string | undefined = c.name;
        if (!displayName) {
          if (others.length === 1) {
            const o: any = others[0];
            displayName = (o.username || o.name || o._id || "").replace(
              /_/g,
              " "
            );
          } else if (others.length > 1) {
            displayName = others
              .map((p: any) => (p.username || p.name).replace(/_/g, " "))
              .filter(Boolean)
              .join(", ");
          } else if (cleaned.length === 1) {
            const only: any = cleaned[0];
            displayName =
              only.username || only.name || only._id || "Conversation";
          }
        }
        let otherUserId: string | undefined;
        if (others.length === 1) {
          const o: any = others[0];
          otherUserId = o._id || o.id || o;
        }
        // Choose avatar ONLY from "others" (exclude current user) to avoid showing self avatar when peer has none
        const otherAvatar = others.find(
          (p: any) => p?.profilePicture
        )?.profilePicture;
        return {
          id: c._id,
          name: displayName || "Conversation",
          lastMessage: c.lastMessage
            ? {
                content: c.lastMessage.content,
                createdAt: c.lastMessage.createdAt,
              }
            : undefined,
          unreadCount: c.unreadCount,
          avatar: otherAvatar,
          otherUserId,
        };
      }),
    [user]
  );

  const refreshConversations = useCallback(async () => {
    // Skip if no auth tokens (logged out state)
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("accessToken");
      if (!token) return;
    }
    setLoadingConversations(true);
    try {
      const r = await chatApi.listConversations();
      setConversations(mapConversations(r.data.data));
    } catch (e) {
      // Silently ignore 401 during logout race
    } finally {
      setLoadingConversations(false);
    }
  }, [mapConversations]);

  const updateUnread = useCallback((conversationId: string, unread: number) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: unread } : c
      )
    );
  }, []);

  useEffect(() => {
    refreshConversations();
  }, [refreshConversations]);
  // Halt further refreshes once logged out
  useEffect(() => {
    const onLoggedOut = () => {
      setConversations([]);
    };
    if (typeof window !== "undefined") {
      window.addEventListener("auth:logged_out", onLoggedOut);
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("auth:logged_out", onLoggedOut);
      }
    };
  }, []);
  useEffect(() => {
    const h = () => refreshConversations();
    window.addEventListener("conversation:refresh", h);
    return () => window.removeEventListener("conversation:refresh", h);
  }, [refreshConversations]);

  const loadMessages = useCallback(async (conversationId: string) => {
    setLoadingMessagesMap((m) => ({ ...m, [conversationId]: true }));
    try {
      const [msgsResp, convResp] = await Promise.all([
        chatApi.getMessages(conversationId, 1, 50).catch((e) => ({ error: e })),
        chatApi.getConversation(conversationId).catch((e) => ({ error: e })),
      ]);
      if (!(msgsResp as any).error) {
        const body = (msgsResp as any).data;
        const mapped: ChatMessage[] = body.data.map((m: any) => {
          const senderId =
            typeof m.sender === "object"
              ? m.sender._id || m.sender.id || m.sender
              : m.sender;
          const readByArr: string[] =
            m.readBy ||
            (typeof m.sender === "object" ? [senderId] : [senderId]);
          return {
            id: m._id,
            content: m.content,
            sender:
              typeof m.sender === "object"
                ? {
                    id: senderId,
                    name: m.sender.username || m.sender.name || "",
                  }
                : { id: senderId, name: senderId },
            createdAt: m.createdAt,
            conversationId: m.conversation,
            attachments: m.attachments || [],
            readBy: readByArr,
            status: deriveStatus(
              m,
              user?._id,
              readByArr,
              participantsByConversation[conversationId]
            ),
          };
        });
        setMessagesByConversation((prev) => ({
          ...prev,
          [conversationId]: mapped,
        }));
        setPagesLoaded((p) => ({ ...p, [conversationId]: 1 }));
        const { pagination } = body;
        setHasMoreMap((h) => ({
          ...h,
          [conversationId]: pagination.page < pagination.pages,
        }));
      }
      if (!(convResp as any).error) {
        const conv = (convResp as any).data.data;
        setParticipantsByConversation((prev) => ({
          ...prev,
          [conversationId]: conv.participants || [],
        }));
      }
    } finally {
      setLoadingMessagesMap((m) => ({ ...m, [conversationId]: false }));
    }
  }, []);

  const loadOlderMessages = useCallback(
    async (conversationId: string) => {
      if (loadingOlderMap[conversationId] || !hasMoreMap[conversationId])
        return;
      const nextPage = (pagesLoaded[conversationId] || 1) + 1;
      setLoadingOlderMap((m) => ({ ...m, [conversationId]: true }));
      try {
        const resp: any = await chatApi
          .getMessages(conversationId, nextPage, 50)
          .catch((e) => ({ error: e }));
        if (!resp.error) {
          const body = resp.data;
          const older: ChatMessage[] = body.data.map((m: any) => {
            const senderId =
              typeof m.sender === "object"
                ? m.sender._id || m.sender.id || m.sender
                : m.sender;
            const readByArr: string[] =
              m.readBy ||
              (typeof m.sender === "object" ? [senderId] : [senderId]);
            return {
              id: m._id,
              content: m.content,
              sender:
                typeof m.sender === "object"
                  ? {
                      id: senderId,
                      name: m.sender.username || m.sender.name || "",
                    }
                  : { id: senderId, name: senderId },
              createdAt: m.createdAt,
              conversationId: m.conversation,
              attachments: m.attachments || [],
              readBy: readByArr,
              status: deriveStatus(
                m,
                user?._id,
                readByArr,
                participantsByConversation[conversationId]
              ),
            };
          });
          setMessagesByConversation((prev) => ({
            ...prev,
            [conversationId]: [...older, ...(prev[conversationId] || [])],
          }));
          setPagesLoaded((p) => ({ ...p, [conversationId]: nextPage }));
          const { pagination } = body;
          setHasMoreMap((h) => ({
            ...h,
            [conversationId]: pagination.page < pagination.pages,
          }));
        }
      } finally {
        setLoadingOlderMap((m) => ({ ...m, [conversationId]: false }));
      }
    },
    [hasMoreMap, loadingOlderMap, pagesLoaded]
  );

  const sendMessage = useCallback(
    async (conversationId: string, content: string, attachments?: any[]) => {
      if (!content && (!attachments || !attachments.length)) return;
      const tempId = `temp-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}`;
      const optimistic: ChatMessage = {
        id: tempId,
        content,
        sender: {
          id: user?._id || "me",
          name: user?.username || user?.name || "Me",
        },
        createdAt: new Date().toISOString(),
        conversationId,
        attachments: attachments || [],
        status: "pending",
        readBy: user?._id ? [user._id] : [],
      };
      setMessagesByConversation((prev) => ({
        ...prev,
        [conversationId]: [...(prev[conversationId] || []), optimistic],
      }));
      setConversations((prev) => {
        const idx = prev.findIndex((c) => c.id === conversationId);
        if (idx === -1) return prev;
        const updated = {
          ...prev[idx],
          lastMessage: { content, createdAt: optimistic.createdAt },
        };
        const without = [...prev.slice(0, idx), ...prev.slice(idx + 1)];
        return [updated, ...without];
      });
      try {
        const res = await chatApi.postMessage(
          conversationId,
          content,
          attachments
        );
        const m: any = res.data.data;
        const real: ChatMessage = {
          id: m._id,
          content: m.content,
          sender:
            typeof m.sender === "object"
              ? {
                  id: m.sender._id || m.sender.id || m.sender,
                  name: m.sender.username || m.sender.name || "",
                }
              : { id: m.sender, name: m.sender },
          createdAt: m.createdAt,
          conversationId: m.conversation,
          attachments: uniqueAttachments(m.attachments || attachments || []),
          readBy: m.readBy || ([user?._id].filter(Boolean) as string[]),
          status: deriveStatus(
            m,
            user?._id,
            m.readBy || [],
            participantsByConversation[conversationId]
          ),
        };
        setMessagesByConversation((prev) => ({
          ...prev,
          [conversationId]: (prev[conversationId] || []).map((msg) =>
            msg.id === tempId ? real : msg
          ),
        }));
        if (typeof window !== "undefined")
          window.dispatchEvent(new Event("conversation:refresh"));
        return real;
      } catch (e) {
        setMessagesByConversation((prev) => ({
          ...prev,
          [conversationId]: (prev[conversationId] || []).map((msg) =>
            msg.id === tempId ? { ...msg, status: "error" } : msg
          ),
        }));
        return undefined;
      }
    },
    [user]
  );

  const sendMessageWithUploads = useCallback(
    async (conversationId: string, content: string, files: File[]) => {
      if (!content && (!files || !files.length)) return;
      if (!files || !files.length)
        return sendMessage(conversationId, content, []);
      const tempId = `temp-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}`;
      const localAttachments = files.map((f) => ({
        url: URL.createObjectURL(f),
        mimeType: f.type,
        originalName: f.name,
        size: f.size,
        type: f.type.startsWith("image/")
          ? "image"
          : f.type.startsWith("video/")
          ? "video"
          : "document",
        _temp: true,
        uploading: true,
      }));
      const optimistic: ChatMessage = {
        id: tempId,
        content,
        sender: {
          id: user?._id || "me",
          name: user?.username || user?.name || "Me",
        },
        createdAt: new Date().toISOString(),
        conversationId,
        attachments: localAttachments,
        status: "pending",
        readBy: user?._id ? [user._id] : [],
      };
      setMessagesByConversation((prev) => ({
        ...prev,
        [conversationId]: [...(prev[conversationId] || []), optimistic],
      }));
      setConversations((prev) => {
        const idx = prev.findIndex((c) => c.id === conversationId);
        if (idx === -1) return prev;
        const updated = {
          ...prev[idx],
          lastMessage: { content, createdAt: optimistic.createdAt },
        };
        const without = [...prev.slice(0, idx), ...prev.slice(idx + 1)];
        return [updated, ...without];
      });
      try {
        const uploaded: UploadedFile[] = await uploadFiles(files);
        const prepared = uploaded.map((a) => ({
          type: a.mimeType.startsWith("image/")
            ? "image"
            : a.mimeType.startsWith("video/")
            ? "video"
            : "document",
          url: a.url,
          mimeType: a.mimeType,
          originalName: a.originalName,
          size: a.size,
        }));
        const res = await chatApi.postMessage(
          conversationId,
          content,
          prepared as any
        );
        const m: any = res.data.data;
        const real: ChatMessage = {
          id: m._id,
          content: m.content,
          sender:
            typeof m.sender === "object"
              ? {
                  id: m.sender._id || m.sender.id || m.sender,
                  name: m.sender.username || m.sender.name || "",
                }
              : { id: m.sender, name: m.sender },
          createdAt: m.createdAt,
          conversationId: m.conversation,
          attachments: uniqueAttachments(m.attachments || prepared),
          readBy: m.readBy || ([user?._id].filter(Boolean) as string[]),
          status: deriveStatus(
            m,
            user?._id,
            m.readBy || [],
            participantsByConversation[conversationId]
          ),
        };
        setMessagesByConversation((prev) => ({
          ...prev,
          [conversationId]: (prev[conversationId] || []).map((msg) =>
            msg.id === tempId ? real : msg
          ),
        }));
        localAttachments.forEach((a) => {
          try {
            URL.revokeObjectURL(a.url);
          } catch {}
        });
        if (typeof window !== "undefined")
          window.dispatchEvent(new Event("conversation:refresh"));
        return real;
      } catch (e) {
        setMessagesByConversation((prev) => ({
          ...prev,
          [conversationId]: (prev[conversationId] || []).map((msg) =>
            msg.id === tempId ? { ...msg, status: "error" } : msg
          ),
        }));
        localAttachments.forEach((a) => {
          try {
            URL.revokeObjectURL(a.url);
          } catch {}
        });
        return undefined;
      }
    },
    [sendMessage, user, participantsByConversation]
  );

  const indicateTyping = useCallback(
    (conversationId: string, typing = true) => {
      if (socket) socket.emit("typing", { conversationId, typing });
    },
    [socket]
  );
  const markRead = useCallback(
    (conversationId: string) => {
      if (socket) socket.emit("mark_read", { conversationId });
    },
    [socket]
  );

  useEffect(() => {
    if (!socket) return;
    const handleNew = (payload: any) => {
      const m = payload?.message || payload;
      if (!m?.conversation) return;
      setMessagesByConversation((prev) => {
        if (!prev[m.conversation]) return prev;
        const senderId =
          typeof m.sender === "object"
            ? m.sender._id || m.sender.id || m.sender
            : m.sender;
        const mapped: ChatMessage = {
          id: m._id,
          content: m.content,
          sender:
            typeof m.sender === "object"
              ? { id: senderId, name: m.sender.username || m.sender.name || "" }
              : { id: senderId, name: senderId },
          createdAt: m.createdAt,
          conversationId: m.conversation,
          attachments: uniqueAttachments(m.attachments || []),
          readBy: m.readBy || [senderId],
          status: deriveStatus(
            m,
            user?._id,
            m.readBy || [],
            participantsByConversation[m.conversation]
          ),
        };
        const existingList = prev[m.conversation];
        // Improved optimistic match: match the most recent pending from same sender with uploading attachments if content empty
        let pendingIdx = existingList.findIndex(
          (x) =>
            x.id.startsWith("temp-") &&
            x.sender.id === mapped.sender.id &&
            (x.content || "") === (mapped.content || "")
        );
        if (pendingIdx === -1) {
          // For media-only messages (no content) find last pending with uploading attachments
          pendingIdx = [...existingList]
            .reverse()
            .findIndex(
              (x) =>
                x.id.startsWith("temp-") &&
                x.sender.id === mapped.sender.id &&
                !x.content &&
                x.attachments?.some((a) => a.uploading)
            );
          if (pendingIdx !== -1) {
            // reverse index to original
            pendingIdx = existingList.length - 1 - pendingIdx;
          }
        }
        if (pendingIdx !== -1) {
          const nextList = [...existingList];
          nextList[pendingIdx] = { ...mapped };
          // Prevent duplicate (in case both optimistic and server id present)
          if (
            !nextList.some((x, i) => i !== pendingIdx && x.id === mapped.id)
          ) {
            return { ...prev, [m.conversation]: nextList };
          }
        }
        if (existingList.some((x) => x.id === mapped.id)) return prev;
        return { ...prev, [m.conversation]: [...existingList, mapped] };
      });
      if (m.conversation === activeConversationId) markRead(m.conversation);
      // Optimistic update of conversation ordering / last message
      setConversations((prev) => {
        const idx = prev.findIndex((c) => c.id === m.conversation);
        if (idx === -1) {
          // conversation was not in list (maybe new) -> fallback refresh
          refreshConversations();
          return prev;
        }
        const existing = prev[idx];
        const updated = {
          ...existing,
          lastMessage: { content: m.content, createdAt: m.createdAt },
        };
        return [updated, ...prev.slice(0, idx), ...prev.slice(idx + 1)];
      });
    };
    const handleUnread = (d: {
      conversationId: string;
      unreadCount?: number;
      unreadDelta?: number;
    }) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== d.conversationId) return c;
          let next = c.unreadCount || 0;
          if (typeof d.unreadCount === "number") next = d.unreadCount;
          else if (typeof d.unreadDelta === "number")
            next = Math.max(0, next + d.unreadDelta);
          return { ...c, unreadCount: next };
        })
      );
    };
    const handlePresence = (d: { userId: string; online: boolean }) => {
      setOnline((prev) => ({ ...prev, [d.userId]: d.online }));
      if (
        activeConversationId &&
        participantsByConversation[activeConversationId]
      ) {
        setParticipantsByConversation((prev) => ({
          ...prev,
          [activeConversationId]: prev[activeConversationId].map((p) =>
            p._id === d.userId ? { ...p, online: d.online } : p
          ),
        }));
      }
    };
    const handleTyping = (d: {
      conversationId: string;
      userId: string;
      typing: boolean;
    }) => {
      if (d.conversationId !== activeConversationId) return;
      setTypingByConversation((prev) => {
        const current = prev[d.conversationId] || {};
        const next = { ...current };
        if (d.typing) next[d.userId] = Date.now();
        else delete next[d.userId];
        return { ...prev, [d.conversationId]: next };
      });
    };
    const handleRead = (d: { conversationId: string; userId: string }) => {
      // Ignore self events (already included in initial readBy for own messages)
      if (user && d.userId === user._id) return;
      setMessagesByConversation((prev) => ({
        ...prev,
        [d.conversationId]: (prev[d.conversationId] || []).map((m) => {
          if (!m.readBy) m.readBy = [];
          if (!m.readBy.includes(d.userId)) m.readBy = [...m.readBy, d.userId];
          const updatedStatus =
            m.sender.id === user?._id
              ? computeStatusFromReadBy(
                  m.readBy,
                  m.sender.id,
                  participantsByConversation[d.conversationId]
                )
              : m.status;
          return { ...m, status: updatedStatus };
        }),
      }));
    };
    (socket as any).on("message:new", handleNew);
    (socket as any).on("unread:update", handleUnread);
    (socket as any).on("presence", handlePresence);
    (socket as any).on("typing", handleTyping);
    (socket as any).on("message:read", handleRead);
    (socket as any).on(
      "conversation:maybe_new",
      (d: { conversationId: string; lastMessage?: any }) => {
        setConversations((prev) => {
          if (prev.some((c) => c.id === d.conversationId)) {
            // Update lastMessage & reorder
            return prev
              .map((c) =>
                c.id === d.conversationId
                  ? {
                      ...c,
                      lastMessage: d.lastMessage
                        ? {
                            content: d.lastMessage.content,
                            createdAt: d.lastMessage.createdAt,
                          }
                        : c.lastMessage,
                    }
                  : c
              )
              .sort(
                (a, b) =>
                  new Date(b.lastMessage?.createdAt || 0).getTime() -
                  new Date(a.lastMessage?.createdAt || 0).getTime()
              );
          }
          // Not present -> refresh list
          refreshConversations();
          return prev;
        });
      }
    );
    return () => {
      (socket as any).off("message:new", handleNew);
      (socket as any).off("unread:update", handleUnread);
      (socket as any).off("presence", handlePresence);
      (socket as any).off("typing", handleTyping);
      (socket as any).off("message:read", handleRead);
      (socket as any).off("conversation:maybe_new");
    };
  }, [
    socket,
    activeConversationId,
    participantsByConversation,
    markRead,
    refreshConversations,
  ]);

  const clearedUnreadRef = React.useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!socket || !activeConversationId) return;
    socket.emit("join_conversation", activeConversationId);
    const conv = conversations.find((c) => c.id === activeConversationId);
    if (
      conv &&
      (conv.unreadCount || 0) > 0 &&
      !clearedUnreadRef.current.has(activeConversationId)
    ) {
      updateUnread(activeConversationId, 0);
      clearedUnreadRef.current.add(activeConversationId);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("conversation:read", {
            detail: { conversationId: activeConversationId },
          })
        );
      }
      markRead(activeConversationId);
    }
    if (!messagesByConversation[activeConversationId])
      loadMessages(activeConversationId);
  }, [
    socket,
    activeConversationId,
    messagesByConversation,
    loadMessages,
    markRead,
    conversations,
    updateUnread,
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!activeConversationId) return;
      setTypingByConversation((prev) => {
        const current = prev[activeConversationId] || {};
        const now = Date.now();
        const filtered: Record<string, number> = {};
        Object.entries(current).forEach(([k, v]) => {
          if (now - v < 2000) filtered[k] = v;
        });
        return { ...prev, [activeConversationId]: filtered };
      });
    }, 1500);
    return () => clearInterval(interval);
  }, [activeConversationId]);

  const messages = activeConversationId
    ? messagesByConversation[activeConversationId] || []
    : [];
  const loadingMessages = activeConversationId
    ? !!loadingMessagesMap[activeConversationId]
    : false;
  const loadingOlder = activeConversationId
    ? !!loadingOlderMap[activeConversationId]
    : false;
  const hasMore = activeConversationId
    ? !!hasMoreMap[activeConversationId]
    : false;
  const participants = activeConversationId
    ? participantsByConversation[activeConversationId] || []
    : [];
  const isGroup = participants.filter(Boolean).length > 2;
  const typingUsers = activeConversationId
    ? typingByConversation[activeConversationId] || {}
    : {};
  const readBy = activeConversationId
    ? readByConversation[activeConversationId] || {}
    : {};

  // Helpers
  function computeStatusFromReadBy(
    readByArr: string[] = [],
    senderId: string,
    participants: any[] = []
  ): ChatMessage["status"] {
    const totalOthers = participants
      .filter((p) => p && (p._id || p.id) !== senderId)
      .map((p) => p._id || p.id);
    if (totalOthers.length && totalOthers.every((id) => readByArr.includes(id)))
      return "read";
    return "sent";
  }

  function deriveStatus(
    rawMsg: any,
    currentUserId?: string,
    readByArr: string[] = [],
    participants?: any[]
  ): ChatMessage["status"] {
    const senderId =
      typeof rawMsg.sender === "object"
        ? rawMsg.sender._id || rawMsg.sender.id || rawMsg.sender
        : rawMsg.sender;
    if (senderId === currentUserId) {
      // Evaluate if all other participants are already in readBy
      if (
        participants &&
        computeStatusFromReadBy(readByArr, senderId, participants) === "read"
      )
        return "read";
      return "sent";
    }
    return rawMsg.status || "sent";
  }

  // Presence backfill: request presence states for all conversation participants on socket connect / conversations load
  useEffect(() => {
    if (!socket || !conversations.length) return;
    const userIds = Array.from(
      new Set(
        conversations.map((c) => c.otherUserId).filter(Boolean) as string[]
      )
    );
    if (userIds.length) (socket as any).emit("check_presence", { userIds });
  }, [socket, conversations]);

  const value: ChatContextValue = React.useMemo(
    () => ({
      conversations,
      loadingConversations,
      refreshConversations,
      updateUnread,
      online,
      activeConversationId,
      setActiveConversation: setActiveConversationId,
      messages,
      loadingMessages,
      loadingOlder,
      hasMore,
      participants,
      isGroup,
      typingUsers,
      readBy,
      sendMessage,
      sendMessageWithUploads,
      loadOlderMessages,
      indicateTyping,
      markRead,
      reconnecting,
    }),
    [
      conversations,
      loadingConversations,
      online,
      activeConversationId,
      messages,
      loadingMessages,
      loadingOlder,
      hasMore,
      participants,
      isGroup,
      typingUsers,
      readBy,
      sendMessage,
      sendMessageWithUploads,
      loadOlderMessages,
      indicateTyping,
      markRead,
      reconnecting,
      refreshConversations,
      updateUnread,
    ]
  );

  // Recompute message statuses once participants for a conversation are available (initial load race fix)
  useEffect(() => {
    if (!user) return;
    setMessagesByConversation((prev) => {
      let changed = false;
      const next: typeof prev = { ...prev };
      Object.entries(prev).forEach(([cid, msgs]) => {
        const participants = participantsByConversation[cid];
        if (!participants || !msgs?.length) return;
        const updated = msgs.map((m) => {
          if (m.sender.id === user._id) {
            const status = computeStatusFromReadBy(
              m.readBy || [],
              m.sender.id,
              participants
            );
            if (status !== m.status) {
              changed = true;
              return { ...m, status };
            }
          }
          return m;
        });
        if (changed) next[cid] = updated;
      });
      return changed ? next : prev;
    });
  }, [participantsByConversation, user]);

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

export const useChatContext = () => {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChatContext must be used within ChatProvider");
  return ctx;
};

// Utility: dedupe attachments by url (fallback to originalName+size)
function uniqueAttachments(list: any[]): any[] {
  const seen = new Set<string>();
  const out: any[] = [];
  list.forEach((a) => {
    if (!a) return;
    const key = a.url || `${a.originalName}-${a.size}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(a);
  });
  return out;
}
