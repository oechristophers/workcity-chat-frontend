"use client";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { chatApi } from "@/lib/chat";
import { useRouter } from "next/navigation";

interface Props {
  open: boolean;
  onClose: () => void;
}

export const StartConversationModal: React.FC<Props> = ({ open, onClose }) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const { data } = await api.get<{ success: boolean; data: any[] }>(
          "/users/search",
          { params: { q: query }, signal: ctrl.signal }
        );
        setResults(data.data);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 400); // debounce
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query, open]);

  const start = async (userId: string) => {
    setCreating(true);
    try {
      const { data } = await chatApi.createConversation([userId]);
      router.push(`/chat/${data.data._id}`);
      onClose();
    } finally {
      setCreating(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-card border rounded-lg shadow-lg p-6 space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold">Start Conversation</h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <div className="space-y-2">
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search username or email"
          />
        </div>
        <div className="max-h-60 overflow-y-auto space-y-1">
          {loading && (
            <div className="text-xs text-muted-foreground">Searching...</div>
          )}
          {!loading && results.length === 0 && query && (
            <div className="text-xs text-muted-foreground">No users found</div>
          )}
          {results.map((u) => (
            <button
              key={u._id}
              onClick={() => start(u._id)}
              className="w-full flex items-center gap-3 text-left px-2 py-2 rounded hover:bg-muted transition"
            >
              {u.profilePicture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={u.profilePicture}
                  alt={u.username || u.name}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs">
                  {(u.username || u.name || "?").charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">
                  {u.username || u.name}
                </div>
                <div className="text-[11px] text-muted-foreground truncate">
                  {u.email}
                </div>
              </div>
            </button>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} type="button">
            Cancel
          </Button>
        </div>
        {creating && (
          <div className="text-xs text-muted-foreground">
            Creating conversation...
          </div>
        )}
      </div>
    </div>
  );
};
