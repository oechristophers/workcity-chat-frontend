"use client";
import { useState, useEffect } from "react";
import { Paperclip, Plus } from "lucide-react";
import Link from "next/link";
import { useChatContext } from "@/context/ChatContext";
import { useNotifications } from "@/hooks/useNotifications";
import { useAuth } from "@/hooks/useAuth";
import { StartConversationModal } from "./StartConversationModal";

export const ConversationList: React.FC<{ activeId?: string }> = ({
  activeId,
}) => {
  const { conversations, online } = useChatContext();
  const { unreadByConversation, clearConversationUnread } =
    useNotifications(activeId);
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  // Normalize conversation display name
  const formatName = (name: string) =>
    name.replace(/_/g, " ").trim();

  useEffect(() => {
    if (conversations.length > 0) setLoading(false);
  }, [conversations]);

  useEffect(() => {
    const handler = (e: any) => {
      const id = e?.detail?.conversationId;
      if (id) clearConversationUnread(id);
    };
    window.addEventListener("conversation:read", handler as any);
    return () =>
      window.removeEventListener("conversation:read", handler as any);
  }, [clearConversationUnread]);

  const Skeleton = () => (
    <>
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-2 px-4 py-3 border-b animate-pulse"
        >
          <div className="w-12 h-12 rounded-full bg-muted-foreground/30 flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-muted-foreground/30 rounded w-3/4" />
            <div className="h-3 bg-muted-foreground/30 rounded w-1/2" />
          </div>
        </div>
      ))}
    </>
  );

  return (
    <div className="h-full border rounded-lg  relative overflow-hidden ">
      {/* Gradient flare */}
      <div className="absolute top-[-15%] left-[-15%] w-[300px] h-[300px] rounded-full bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 opacity-20 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-15%] w-[300px] h-[300px] rounded-full bg-gradient-to-br from-fuchsia-600 via-violet-600 to-indigo-600 opacity-20 blur-3xl pointer-events-none" />

      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur border-b p-2 flex justify-between items-center ">
        <span className="text-xl font-semibold">Chats</span>
        <button
          onClick={() => setOpen(true)}
          className="p-2 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white hover:opacity-90 transition"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <Skeleton />
      ) : (
        conversations.map((c) => {
          const unread = unreadByConversation[c.id] ?? c.unreadCount;
          return (
            <Link
              key={c.id}
              href={`/chat/${c.id}`}
              onClick={() => {
                clearConversationUnread(c.id);
                if (typeof window !== "undefined") {
                  window.dispatchEvent(
                    new CustomEvent("conversation:read", {
                      detail: { conversationId: c.id },
                    })
                  );
                }
              }}
              className={`block px-4 py-3 border-b hover:bg-muted transition ${
                activeId === c.id ? "bg-muted" : ""
              }`}
            >
              <div className="flex justify-between items-center gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {c.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={c.avatar}
                      alt={c.name}
                      className="w-12 h-12 rounded-full object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-xs flex-shrink-0">
                      {formatName(c.name).charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="font-medium truncate flex items-center gap-1">
                    {formatName(c.name)}
                    {c.otherUserId && online[c.otherUserId] && (
                      <span className="w-2 h-2 rounded-full bg-green-500" />
                    )}
                  </div>
                </div>
                {unread ? (
                  <span className="bg-primary text-primary-foreground rounded-full text-xs px-2 py-0.5">
                    {unread}
                  </span>
                ) : null}
              </div>
              <div className="text-xs text-muted-foreground truncate flex items-center gap-1 ml-14 -mt-2">
                {c.lastMessage?.content ? (
                  c.lastMessage.content
                ) : c.lastMessage ? (
                  <Paperclip className="w-3 h-3 shrink-0" />
                ) : (
                  "No messages yet"
                )}
              </div>
            </Link>
          );
        })
      )}

      <StartConversationModal open={open} onClose={() => setOpen(false)} />
    </div>
  );
};
