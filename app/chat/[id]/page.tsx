// src/app/chat/[id]/page.tsx
"use client";
import { ChatWindow } from "@/components/ChatWindow";
import { ConversationList } from "@/components/ConversationList";
import { useParams } from "next/navigation";

export default function ChatPage() {
  const { id } = useParams<{ id: string }>();
  return (
    // This parent container sets the overall height
    <div className="h-[calc(100vh-4rem)] flex">
      <div className="hidden md:block w-96">
        <ConversationList activeId={id} />
      </div>
      {/* This container will make ChatWindow fill the available space */}
      <div className="flex-1 flex">
        <ChatWindow conversationId={id} />
      </div>
    </div>
  );
}