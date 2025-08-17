"use client";
import { useState, useRef, useEffect } from "react";
import { useSocket } from "@/hooks/useSocket";
import { chatApi } from "@/lib/chat"; // still used for attachments; sending moved to context
import { uploadFiles, UploadedFile } from "@/lib/files";
import { Paperclip, SendHorizonal } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useChatContext } from "@/context/ChatContext";

export const MessageInput: React.FC<{
  conversationId: string;
  onSent: (m: any) => void;
}> = ({ conversationId, onSent }) => {
  const [text, setText] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [pendingFiles, setPendingFiles] = useState<
    { file: File; url: string }[]
  >([]);
  const [uploading, setUploading] = useState(false);
  const { socket } = useSocket();
  const { user } = useAuth();
  const { sendMessage, sendMessageWithUploads } = useChatContext();

  const send = async () => {
    if (!text.trim() && pendingFiles.length === 0) return;
    const selected = [...pendingFiles];
    // Clear UI immediately (optimistic removal from input area)
    setPendingFiles([]);
    if (fileRef.current) fileRef.current.value = "";
    onSent(null);
    setText("");
    let ok = true;
    if (selected.length > 0) {
      const result = await sendMessageWithUploads(
        conversationId,
        text,
        selected.map((p) => p.file)
      );
      ok = !!result;
    } else {
      const result = await sendMessage(conversationId, text, []);
      ok = !!result;
    }
    if (ok) {
      // Success: revoke old object URLs
      selected.forEach((p) => {
        try {
          URL.revokeObjectURL(p.url);
        } catch {}
      });
    } else {
      // Failure: restore attachments so user can retry (recreate object URLs)
      const restored = selected.map((p) => ({
        file: p.file,
        url: URL.createObjectURL(p.file),
      }));
      setPendingFiles(restored);
    }
    // Removed socket emit to avoid creating a duplicate message (HTTP already persisted message)
    // Trigger a lightweight global event so ConversationList can refresh ordering immediately
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("conversation:refresh"));
    }
  };

  const onPickFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const additions = Array.from(e.target.files).map((f) => ({
      file: f,
      url: URL.createObjectURL(f),
    }));
    setPendingFiles((prev) => [...prev, ...additions]);
  };

  useEffect(() => {
    if (!socket) return;
    if (!text) return;
    socket.emit("typing", { conversationId, typing: true });
    const to = setTimeout(() => {
      socket.emit("typing", { conversationId, typing: false });
    }, 1500);
    return () => clearTimeout(to);
  }, [text, socket, conversationId]);

  return (
    <div className="flex gap-2 items-end ">
      <div className="flex-1 flex flex-col gap-2">
        {pendingFiles.length > 0 && (
          <div className="flex gap-2 flex-wrap items-end">
            {pendingFiles.map((pf) => {
              const f = pf.file;
              const isImage = f.type.startsWith("image/");
              const isVideo = f.type.startsWith("video/");
              return (
                <div
                  key={`${f.name}-${f.lastModified}`}
                  className={`relative rounded-md overflow-hidden group border flex items-center justify-center ${
                    isImage || isVideo
                      ? "w-20 h-20 bg-black/10"
                      : "px-2 py-2 bg-muted"
                  }`}
                >
                  {isImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={pf.url}
                      alt={f.name}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}
                  {isVideo && (
                    <div className="w-full h-full flex items-center justify-center text-[10px] font-medium">
                      Video
                    </div>
                  )}
                  {!isImage && !isVideo && (
                    <span className="text-[10px] max-w-[90px] truncate">
                      {f.name}
                    </span>
                  )}
                  {uploading && (
                    <div
                      className={`absolute ${
                        isImage ? "inset-0" : "right-1 top-1 w-4 h-4"
                      } flex items-center justify-center bg-black/30 ${
                        isImage ? "backdrop-blur-sm" : ""
                      }`}
                    >
                      <span className="w-5 h-5 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}
                  <button
                    onClick={() => {
                      URL.revokeObjectURL(pf.url);
                      setPendingFiles((prev) => prev.filter((p) => p !== pf));
                    }}
                    className="absolute -top-1 -right-1 bg-black/60 text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition"
                    type="button"
                    disabled={uploading}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        )}
        <div className="relative">
          <textarea
            value={text}
            rows={1}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Message..."
            className="w-full resize-none rounded-xl border bg-background/60 backdrop-blur px-4 py-2 pr-16 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm shadow-sm"
          />
          <div className="absolute right-2 top-0 mt-[0.4rem] flex gap-1">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="text-xs px-2 py-1 rounded-md bg-muted hover:bg-muted/70 transition"
            >
              <Paperclip className="w-3 h-3" />
            </button>
            <button
              onClick={send}
              type="button"
              disabled={uploading}
              className="text-xs px-3 py-1 rounded-md  text-purple-500 hover:brightness-110 disabled:opacity-50 transition"
            >
              <SendHorizonal className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
      <input
        type="file"
        ref={fileRef}
        className="hidden"
        multiple
        onChange={onPickFiles}
      />
    </div>
  );
};
