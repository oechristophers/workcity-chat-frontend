"use client";
import { useNotifications } from "@/hooks/useNotifications";
import { useEffect } from "react";
import Link from "next/link";

export const NotificationBell = () => {
  const { unreadByConversation, clearConversationUnread } = useNotifications();
  useEffect(() => {
    const handler = (e: any) => {
      const id = e?.detail?.conversationId;
      if (id) clearConversationUnread(id);
    };
    window.addEventListener("conversation:read", handler as any);
    return () =>
      window.removeEventListener("conversation:read", handler as any);
  }, [clearConversationUnread]);
  const total = Object.values(unreadByConversation).reduce((a, b) => a + b, 0);
  return (
    <Link href="/inbox" className="relative inline-block">
      <span role="img" aria-label="bell">
        🔔
      </span>
      {total > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] rounded-full px-1">
          {total}
        </span>
      )}
    </Link>
  );
};
