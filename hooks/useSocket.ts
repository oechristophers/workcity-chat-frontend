"use client";
import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "./useAuth";

interface ServerToClientEvents {
  "message:new": (data: any) => void;
  typing: (data: {
    conversationId: string;
    userId: string;
    typing: boolean;
  }) => void;
  "message:read": (data: { conversationId: string; userId: string }) => void;
  "unread:update": (data: {
    conversationId: string;
    userId: string;
    unreadDelta?: number;
    unreadCount?: number;
  }) => void;
  presence: (data: { userId: string; online: boolean }) => void;
}
interface ClientToServerEvents {
  join_conversation: (conversationId: string) => void;
  send_message: (data: { conversationId: string; content: string }) => void;
  typing: (data: { conversationId: string; typing: boolean }) => void;
  mark_read: (data: { conversationId: string }) => void;
  check_presence?: (data: { userIds: string[] }) => void;
  heartbeat?: () => void;
}

export const useSocket = () => {
  const { user } = useAuth();
  const socketRef = useRef<Socket<
    ServerToClientEvents,
    ClientToServerEvents
  > | null>(null);
  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);

  useEffect(() => {
    if (!user) return;
    const s: Socket<ServerToClientEvents, ClientToServerEvents> = io(
      "http://localhost:5000",
      {
        auth: {
          token:
            typeof window !== "undefined"
              ? localStorage.getItem("accessToken")
              : "",
        },
        autoConnect: true,
      }
    );
    socketRef.current = s;

    const handleConnect = () => {
      setConnected(true);
      setReconnecting(false);
    };
    const handleDisconnect = () => {
      setConnected(false);
    };

    s.on("connect", handleConnect);
    s.on("disconnect", handleDisconnect);
    s.io.on("reconnect_attempt", () => setReconnecting(true));
    s.io.on("reconnect", () => setReconnecting(false));

    // Heartbeat interval
    const hb = setInterval(() => {
      s.emit("heartbeat");
    }, 30000); // every 30s

    return () => {
      s.off("connect", handleConnect);
      s.off("disconnect", handleDisconnect);
      s.disconnect();
      clearInterval(hb);
    };
  }, [user]);

  const joinConversation = (conversationId: string) =>
    socketRef.current?.emit("join_conversation", conversationId);
  const sendMessage = (conversationId: string, content: string) =>
    socketRef.current?.emit("send_message", { conversationId, content });
  const indicateTyping = (conversationId: string, typing = true) =>
    socketRef.current?.emit("typing", { conversationId, typing });
  const markRead = (conversationId: string) =>
    socketRef.current?.emit("mark_read", { conversationId });

  return {
    socket: socketRef.current,
    connected,
    reconnecting,
    joinConversation,
    sendMessage,
    indicateTyping,
    markRead,
  };
};
