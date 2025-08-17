import "./globals.css";
import type { Metadata } from "next";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { Navbar } from "@/components/Navbar";
import { ChatProvider } from "@/context/ChatContext";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "Workcity Chat",
  description: "Real-time chat application",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground overflow-x-hidden">
        <ThemeProvider>
          <AuthProvider>
            <ChatProvider>
              <Navbar />
              {children}
              <Toaster position="top-right" richColors />
            </ChatProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
