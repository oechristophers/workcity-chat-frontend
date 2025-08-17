"use client";
import { ConversationList } from "@/components/ConversationList";

export default function InboxPage() {
  return (
    <div className="h-[calc(100vh-4rem)] flex">
      <div className="w-full md:w-80 border-r">
        <ConversationList />
      </div>
      <div className="flex-1 hidden md:flex items-center justify-center text-muted-foreground">
        Select a conversation
      </div>
    </div>
  );
}
