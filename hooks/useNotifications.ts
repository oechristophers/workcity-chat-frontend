"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { useSocket } from "./useSocket";
import { toast } from "sonner";
import { chatApi } from "@/lib/chat";

interface NotificationState {
  unreadByConversation: Record<string, number>;
}

export const useNotifications = (activeConversationId?: string) => {
  const { socket } = useSocket();
  const [state, setState] = useState<NotificationState>({
    unreadByConversation: {},
  });
  const initFetchedRef = useRef(false);

  // Fetch initial unread counts from conversations list once
  useEffect(() => {
    if (initFetchedRef.current) return;
    initFetchedRef.current = true;
    chatApi
      .listConversations(1, 100)
      .then((res) => {
        const map: Record<string, number> = {};
        res.data.data.forEach((c: any) => {
          if (c.unreadCount) map[c._id] = c.unreadCount;
        });
        if (Object.keys(map).length) {
          setState({ unreadByConversation: map });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!socket) return;

    const increment = (conversationId: string) => {
      setState((s) => ({
        unreadByConversation: {
          ...s.unreadByConversation,
          [conversationId]: (s.unreadByConversation[conversationId] || 0) + 1,
        },
      }));
    };

    const onMessageNew = (payload: any) => {
      // Support payload.message or direct message
      const m = payload?.message || payload;
      const conversationId =
        m.conversationId || m.conversation || m.conversation_id;
      if (!conversationId) return;
      if (conversationId !== activeConversationId) {
        increment(conversationId);
        toast.success(
          `New message$${
            m.sender?.name ? ` from ${m.sender.name}` : ""
          }`.replace("$", "")
        );
      } else if (activeConversationId) {
        socket.emit("mark_read", { conversationId: activeConversationId });
      }
    };

    const onUnreadUpdate = (data: {
      conversationId: string;
      unreadCount?: number;
      unreadDelta?: number;
    }) => {
      setState((s) => {
        const prev = s.unreadByConversation[data.conversationId] || 0;
        let nextValue = prev;
        if (typeof data.unreadCount === "number") nextValue = data.unreadCount;
        else if (typeof data.unreadDelta === "number")
          nextValue = Math.max(0, prev + data.unreadDelta);
        return {
          unreadByConversation: {
            ...s.unreadByConversation,
            [data.conversationId]: nextValue,
          },
        };
      });
    };

    (socket as any).on("message:new", onMessageNew);
    (socket as any).on("unread:update", onUnreadUpdate);
    return () => {
      (socket as any).off("message:new", onMessageNew);
      (socket as any).off("unread:update", onUnreadUpdate);
    };
  }, [socket, activeConversationId]);

  const clearConversationUnread = useCallback((conversationId: string) => {
    setState((s) => {
      const { [conversationId]: _removed, ...rest } = s.unreadByConversation;
      return { unreadByConversation: rest };
    });
  }, []);

  const markConversationRead = useCallback(
    (conversationId: string) => {
      clearConversationUnread(conversationId);
      socket?.emit("mark_read", { conversationId });
    },
    [clearConversationUnread, socket]
  );

  const totalUnread = Object.values(state.unreadByConversation).reduce(
    (a, b) => a + b,
    0
  );

  const resetAll = () => setState({ unreadByConversation: {} });

  return {
    unreadByConversation: state.unreadByConversation,
    totalUnread,
    clearConversationUnread,
    markConversationRead,
    resetAll,
  };
};
