"use client";
import { useAuth } from "@/hooks/useAuth";
import { motion } from "framer-motion";
import { FileText } from "lucide-react";
import Image from "next/image";

interface Props {
  message: any;
  participants?: any[];
}

export const MessageBubble: React.FC<Props> = ({
  message,
  participants = [],
}) => {
  const { user } = useAuth();
  const mine = message.sender.id === user?._id;
  // For double-check we now simply rely on per-message status already derived in context.
  const allRead = mine && message.status === "read";
  return (
    <div className={`group flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className={`flex max-w-full gap-2 ${
          mine ? "flex-row-reverse" : "flex-row"
        }`}
      >
        <motion.div
          layout
          className={`relative max-w-[78vw] md:max-w-[30vw] rounded-2xl px-3 py-2 text-sm shadow-sm ring-1 ring-black/5 dark:ring-white/5 transition-colors ${
            mine
              ? "bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white"
              : "bg-muted/60 backdrop-blur supports-[backdrop-filter]:bg-muted/40"
          }`}
        >
          {message.content && (
            <div className="whitespace-pre-wrap leading-relaxed break-words">
              {message.content}
            </div>
          )}
          {message.attachments?.length ? (
            <div
              className={`mt-2 gap-2 ${
                message.attachments.length === 1
                  ? "flex flex-col"
                  : "grid grid-cols-2"
              }`}
            >
              {message.attachments.map((a: any, idx: number) => {
                const type = a.mimeType || "";
                if (type.startsWith("image/")) {
                  return (
                    // eslint-disable-next-line @next/next/no-img-element
                    <a
                      key={a.url}
                      href={a.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`relative group/image block rounded overflow-hidden border bg-background/20 ${
                        message.attachments.length === 1
                          ? "w-[208px] h-[208px]"
                          : "w-full h-32"
                      }`}
                    >
                      <Image
                        src={a.url}
                        alt={a.originalName}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover/image:scale-105"
                        loading="lazy"
                        width={320}
                        height={320}
                      />
                      {a.uploading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                          <span className="w-6 h-6 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />
                        </div>
                      )}
                      {/* Removed filename overlay for images */}
                    </a>
                  );
                }
                if (type.startsWith("video/")) {
                  return (
                    <video
                      key={a.url}
                      src={a.url}
                      controls
                      className={`${
                        message.attachments.length === 1
                          ? "w-[240px] h-[200px]"
                          : "h-32 w-full"
                      } object-cover rounded border`}
                    />
                  );
                }
                return (
                  <a
                    key={a.url}
                    href={a.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center gap-2 text-xs p-2 rounded border bg-background/30 hover:bg-background/50 transition ${
                      message.attachments.length === 1
                        ? "w-52 h-20"
                        : "w-48 h-16"
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span className="truncate" title={a.originalName}>
                      {a.originalName}
                    </span>
                    {a.uploading && (
                      <span className="ml-2 w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    )}
                  </a>
                );
              })}
            </div>
          ) : null}
          <div className="flex items-end gap-1 mt-1">
            <div className="text-[10px] opacity-70 tabular-nums">
              {new Date(message.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
            {mine && (
              <div className="text-[10px] opacity-70 flex items-center gap-0.5">
                {message.status === "error" && (
                  <span className="text-red-400">!</span>
                )}
                {message.status === "pending" &&
                  message.attachments?.some((a: any) => a.uploading) && (
                    <span className="inline-block w-2 h-2 rounded-full bg-current animate-pulse" />
                  )}
                {message.status === "pending" &&
                  !message.attachments?.some((a: any) => a.uploading) && (
                    <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin inline-block" />
                  )}
                {message.status !== "pending" &&
                  (allRead ? (
                    <span className="text-emerald-300">✔✔</span>
                  ) : (
                    <span>✔</span>
                  ))}
              </div>
            )}
          </div>
          {/* Hover action bar removed per request */}
        </motion.div>
      </div>
    </div>
  );
};
