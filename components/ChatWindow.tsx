"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageInput } from "./MessageInput";
import { MessageBubble } from "./MessageBubble";
import { useAuth } from "@/hooks/useAuth";
import { useChatContext } from "@/context/ChatContext";

interface Message {
  id: string;
  content: string;
  sender: { id: string; name: string };
  createdAt: string;
  conversationId: string;
}

export const ChatWindow: React.FC<{ conversationId: string }> = ({
  conversationId,
}) => {
  const {
    setActiveConversation,
    activeConversationId,
    messages,
    loadingMessages,
    participants,
    isGroup,
    typingUsers,
  } = useChatContext() as any;

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const { user } = useAuth();

  const headerTitle = (() => {
    const validParticipants = participants.filter(Boolean);
    if (validParticipants.length === 2) {
      const other =
        validParticipants.find((p: any) => p._id !== user?._id) ||
        validParticipants[0];
      return other?.username || other?.name || "Conversation";
    }
    if (validParticipants.length < 2) return "Conversation";

    const names = Array.from(
      new Set(
        validParticipants.map((p: any) => p.username || p.name).filter(Boolean)
      )
    );
    return names.join(", ");
  })();

  useEffect(() => {
    setActiveConversation(conversationId);
    return () => {
      if (activeConversationId === conversationId)
        setActiveConversation(undefined);
    };
  }, [conversationId, setActiveConversation, activeConversationId]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    if (nearBottom) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const typingDisplayNames = Object.keys(typingUsers)
    .filter((id) => id !== user?._id)
    .map((id) => {
      const p = participants.find((x: any) => x._id === id);
      return p?.username || p?.name || "Someone";
    });

  return (
    <div className="flex flex-col w-full  bg-background/40 backdrop-blur supports-[backdrop-filter]:bg-background/60 relative overflow-hidden">
      {/* Background gradients */}
      <div className="absolute top-[-20%] left-[-20%] w-[320px] h-[320px] rounded-full bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 opacity-15 blur-3xl pointer-events-none" />{" "}
      {/* 
      <div className="absolute bottom-[-20%] right-[-20%] w-[320px] h-[320px] rounded-full bg-gradient-to-br from-fuchsia-600 via-violet-600 to-indigo-600 opacity-15 blur-3xl pointer-events-none" /> */}
      {/* Header */}
      <div className="border-b rounded p-3 flex items-center justify-between gap-4 bg-background/70 backdrop-blur">
        <div className="flex flex-col">
          <div className="font-semibold text-sm md:text-base flex items-center gap-2">
            {headerTitle}
            {participants.some((p: any) => p._id !== user?._id && p.online) && (
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            )}
          </div>
          <div className="text-[11px] text-muted-foreground truncate max-w-[60vw]">
            {isGroup
              ? `${participants.length} participants`
              : participants
                  .filter((p: any) => p._id !== user?._id)
                  .map(
                    (p: any) => p.status || (p.online ? "Online" : "Offline")
                  )
                  .join(", ")}
          </div>
        </div>
      </div>
      {/* Messages */}
      <div
        ref={listRef}
        className="flex-1 overflow-y-auto p-4 space-y-2 scroll-smooth scrollbar-none "
        style={{
          scrollbarWidth: "none", // Firefox
          msOverflowStyle: "none", // IE 10+
        }}
      >
        <style>
          {`
            div::-webkit-scrollbar {
              display: none;
            }
          `}
        </style>

        {loadingMessages && (
          <div className="space-y-3 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className={`h-4 rounded ${
                  i % 2 === 0 ? "w-3/4 bg-muted" : "w-1/2 bg-muted"
                }`}
              />
            ))}
          </div>
        )}

        <AnimatePresence initial={false}>
          {!loadingMessages &&
            messages.map((m: Message, idx: number) => {
              const currentDay = new Date(m.createdAt).toDateString();
              const prevDay =
                idx > 0
                  ? new Date(messages[idx - 1].createdAt).toDateString()
                  : null;
              const showDay = currentDay !== prevDay;

              return (
                <div key={m.id + (showDay ? "-with-day" : "")}>
                  {showDay && (
                    <div className="sticky top-2 z-0 mb-2 flex justify-center">
                      <span className="text-[10px] px-2 py-1 rounded-full bg-muted/70 text-muted-foreground tracking-wide uppercase">
                        {new Date(m.createdAt).toLocaleDateString(undefined, {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                          year:
                            new Date().getFullYear() ===
                            new Date(m.createdAt).getFullYear()
                              ? undefined
                              : "numeric",
                        })}
                      </span>
                    </div>
                  )}
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                  >
                    <MessageBubble message={m} participants={participants} />
                  </motion.div>
                </div>
              );
            })}
        </AnimatePresence>

        {typingDisplayNames.length > 0 && (
          <div className="flex items-center gap-2 pl-1">
            <div className="flex gap-1">
              <span className="w-2 h-2 bg-primary/70 rounded-full animate-bounce [animation-delay:-0.2s]" />
              <span className="w-2 h-2 bg-primary/50 rounded-full animate-bounce [animation-delay:-0.1s]" />
              <span className="w-2 h-2 bg-primary/30 rounded-full animate-bounce" />
            </div>
            <div className="text-xs text-muted-foreground">
              {typingDisplayNames.join(", ")} typing...
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
      {/* Input */}
      <div className="border-t p-2 bg-background/70 backdrop-blur">
        <MessageInput conversationId={conversationId} onSent={() => {}} />
      </div>
    </div>
  );
};
