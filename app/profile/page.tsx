"use client";
import { useAuth } from "@/hooks/useAuth";
import { useState } from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import { uploadFile } from "@/lib/files";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function ProfilePage() {
  const { user, refresh } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [username, setUsername] = useState(user?.username || "");
  const [passwordCurrent, setPasswordCurrent] = useState("");
  const [passwordNew, setPasswordNew] = useState("");
  const [pwdSaving, setPwdSaving] = useState(false);
  const [profilePicture, setProfilePicture] = useState<string | undefined>(
    user?.profilePicture
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    setUploading(true);
    try {
      const up = await uploadFile(e.target.files[0]);
      setProfilePicture(up.url);
    } finally {
      setUploading(false);
    }
  };

  const onSave = async () => {
    setSaving(true);
    try {
      await api.put("/auth/profile", {
        name,
        email,
        username,
        profilePicture,
      });
      await refresh();
      toast.success("Profile updated");
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const onChangePassword = async () => {
    if (!passwordCurrent || !passwordNew) return;
    setPwdSaving(true);
    try {
      await api.post("/users/password", {
        currentPassword: passwordCurrent,
        newPassword: passwordNew,
      });
      setPasswordCurrent("");
      setPasswordNew("");
      toast.success("Password updated");
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Password update failed");
    } finally {
      setPwdSaving(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto p-6 space-y-4 overflow-hidden">
      {/* Gradient blobs for flare */}
      <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] rounded-full bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 opacity-30 blur-3xl animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] rounded-full bg-gradient-to-br from-fuchsia-600 via-violet-600 to-indigo-600 opacity-30 blur-3xl animate-pulse" />

      <h1 className="text-2xl font-semibold">Profile</h1>
      <div className="flex items-center gap-4">
        <div className="w-20 h-20 rounded-full overflow-hidden bg-muted flex items-center justify-center text-sm">
          {profilePicture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profilePicture}
              alt="avatar"
              className="w-full h-full object-cover"
            />
          ) : (
            <span>No Photo</span>
          )}
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wide mb-1">
            Profile Picture
          </label>
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={handleFile}
          />
          {uploading && (
            <div className="text-xs text-muted-foreground mt-1">
              Uploading...
            </div>
          )}
        </div>
      </div>
      <div className="space-y-2">
        <label className="block text-sm font-medium">Name</label>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-2">
        <label className="block text-sm font-medium">Email</label>
        <Input value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="space-y-2">
        <label className="block text-sm font-medium">Username</label>
        <Input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Unique username"
        />
      </div>
      <div className="pt-4 border-t mt-6 space-y-4">
        <h2 className="text-lg font-semibold">Change Password</h2>
        <div className="space-y-2">
          <label className="block text-sm font-medium">Current Password</label>
          <Input
            type="password"
            value={passwordCurrent}
            onChange={(e) => setPasswordCurrent(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium">New Password</label>
          <Input
            type="password"
            value={passwordNew}
            onChange={(e) => setPasswordNew(e.target.value)}
          />
        </div>
        <Button
          type="button"
          onClick={onChangePassword}
          disabled={pwdSaving || !passwordCurrent || !passwordNew}
          className="w-full"
        >
          {pwdSaving ? "Updating..." : "Update Password"}
        </Button>
      </div>
      <Button
        type="button"
        onClick={onSave}
        disabled={saving}
        className="w-full"
      >
        {saving ? "Saving..." : "Save Profile"}
      </Button>
    </div>
  );
}
