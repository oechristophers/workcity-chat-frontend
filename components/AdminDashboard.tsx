"use client";
import { useEffect, useState } from "react";
import api from "@/lib/api";
import { toast } from "sonner";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  username?: string;
}

interface Metrics {
  users: number;
  conversations: number;
  messages: number;
  files: number;
}

export const AdminDashboard = () => {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const roles = ["admin", "agent", "customer", "designer", "merchant"]; // sync with backend

  useEffect(() => {
    Promise.all([
      api.get("/admin/users").catch((e) => ({ error: e })),
      api.get("/admin/metrics").catch(() => ({ data: {} })),
    ])
      .then(([usersRes, metricsRes]) => {
        if ((usersRes as any).error) {
          toast.error("Failed to load users");
        } else {
          const usersPayload: any = (usersRes as any).data;
          if (usersPayload && usersPayload.success)
            setUsers(usersPayload.data || []);
          else if (Array.isArray(usersPayload)) setUsers(usersPayload as any);
        }
        const metricsPayload: any = (metricsRes as any).data;
        if (metricsPayload?.success && metricsPayload.data) {
          const m = metricsPayload.data;
          setMetrics({
            users: m.users ?? 0,
            conversations: m.conversations ?? 0,
            messages: m.messages ?? 0,
            files: m.attachments ?? m.files ?? 0,
          });
        }
      })
      .catch(() => toast.error("Failed loading admin data"))
      .finally(() => setLoading(false));
  }, []);

  const updateRole = async (id: string, role: string) => {
    setUpdatingId(id);
    try {
      const res = await api.put(`/admin/users/${id}/role`, { role });
      const payload: any = res.data;
      const nextRole = payload?.data?.role || role;
      setUsers((u) =>
        u.map((x) => (x.id === id ? { ...x, role: nextRole } : x))
      );
      toast.success(`Role updated to ${nextRole}`);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to update role");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="p-6 space-y-4">
         {/* Gradient blobs for flare */}
      <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] rounded-full bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 opacity-30 blur-3xl " />
      <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] rounded-full bg-gradient-to-br from-fuchsia-600 via-violet-600 to-indigo-600 opacity-30 blur-3xl " />

      <h1 className="text-2xl font-semibold">Admin Dashboard</h1>
      {metrics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="p-3 border rounded bg-muted">
            <div className="text-xl font-semibold">{metrics.users}</div>
            <div className="text-xs uppercase tracking-wide">Users</div>
          </div>
          <div className="p-3 border rounded bg-muted">
            <div className="text-xl font-semibold">{metrics.conversations}</div>
            <div className="text-xs uppercase tracking-wide">Conversations</div>
          </div>
          <div className="p-3 border rounded bg-muted">
            <div className="text-xl font-semibold">{metrics.messages}</div>
            <div className="text-xs uppercase tracking-wide">Messages</div>
          </div>
          <div className="p-3 border rounded bg-muted">
            <div className="text-xl font-semibold">{metrics.files}</div>
            <div className="text-xs uppercase tracking-wide">Files</div>
          </div>
        </div>
      )}
      {loading && (
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 rounded bg-muted" />
            ))}
          </div>
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-8 rounded bg-muted" />
            ))}
          </div>
        </div>
      )}
      <table className="w-full text-sm border">
        <thead>
          <tr className="bg-muted">
            <th className="text-left p-2 border-r">Name</th>
            <th className="text-left p-2 border-r">Email</th>
            <th className="text-left p-2 border-r">Username</th>
            <th className="text-left p-2 border-r">Role</th>
            <th className="text-left p-2">Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-t">
              <td className="p-2 border-r">{u.name}</td>
              <td className="p-2 border-r">{u.email}</td>
              <td className="p-2 border-r">{u.username || "-"}</td>
              <td className="p-2 border-r">{u.role}</td>
              <td className="p-2">
                <div className="flex items-center gap-2">
                  <select
                    className="text-xs border rounded px-2 py-1 bg-background"
                    value={u.role}
                    disabled={updatingId === u.id}
                    onChange={(e) => updateRole(u.id, e.target.value)}
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  {updatingId === u.id && (
                    <span className="text-[10px] opacity-60">Saving...</span>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
