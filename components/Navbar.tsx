// src/components/Navbar.tsx
"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/context/ThemeContext";
import { NotificationBell } from "@/components/NotificationBell";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Home,
  Inbox,
  User,
  Shield,
  LogOut,
  LogIn,
  UserPlus,
  Sun,
  Moon,
} from "lucide-react";

export const Navbar = () => {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();

  return (
    <nav
      className="h-16 px-6 flex items-center justify-between relative z-50 **w-full**
      bg-white/5 dark:bg-black/20 backdrop-blur-xl
      border-b border-transparent
      "
    >
      {/* Gradient flares */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[-40%] left-[-25%] w-72 h-72 bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 rounded-full blur-3xl opacity-25" />
        <div className="absolute bottom-[-30%] right-[-20%] w-80 h-80 bg-gradient-to-br from-fuchsia-600 via-violet-600 to-indigo-600 rounded-full blur-3xl opacity-25" />
      </div>

      {/* Left side */}
      <div className="flex items-center gap-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-bold text-lg relative group"
        >
          <span className="">Workcity</span>
        </Link>

        {user && (
          <Link
            href="/inbox"
            className="p-2 rounded-full bg-white/5 hover:bg-gradient-to-br hover:from-indigo-600 hover:via-violet-600 hover:to-fuchsia-600 transition-colors"
          >
            <Inbox className="w-5 h-5" />
          </Link>
        )}
        {user && (
          <Link
            href="/profile"
            className="p-2 rounded-full bg-white/5 hover:bg-gradient-to-br hover:from-indigo-600 hover:via-violet-600 hover:to-fuchsia-600 transition-colors"
          >
            <User className="w-5 h-5" />
          </Link>
        )}
        {user?.role === "admin" && (
          <Link
            href="/admin"
            className="p-2 rounded-full bg-white/5 hover:bg-gradient-to-br hover:from-indigo-600 hover:via-violet-600 hover:to-fuchsia-600 transition-colors"
          >
            <Shield className="w-5 h-5" />
          </Link>
        )}
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4">
        {user && <NotificationBell />}

        {/* Theme toggle */}
        <div className="flex items-center gap-2">
          <Sun className="w-4 h-4 opacity-70" />
          <Switch checked={theme === "dark"} onClick={toggle} />
          <Moon className="w-4 h-4 opacity-70" />
        </div>

        {user ? (
          <Button
            size="icon"
            onClick={logout}
            className="rounded-full bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white shadow-md hover:opacity-90"
          >
            <LogOut className="w-5 h-5" />
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button
              asChild
              size="icon"
              className="rounded-full bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white shadow-md hover:opacity-90"
            >
              <Link href="/login">
                <LogIn className="w-5 h-5" />
              </Link>
            </Button>
            <Button
              asChild
              size="icon"
              className="rounded-full bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white shadow-md hover:opacity-90"
            >
              <Link href="/register">
                <UserPlus className="w-5 h-5" />
              </Link>
            </Button>
          </div>
        )}
      </div>
    </nav>
  );
};