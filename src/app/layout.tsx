import "./globals.css";
import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Sidebar } from "@/components/Sidebar";
import { Providers } from "@/components/Providers";
import { auth } from "@/auth";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "DevFlow — Project Management for Dev Teams",
  description: "Board, Gantt, Calendar, Chat + CI/CD in one tool",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const authed = !!session?.user;
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${mono.variable}`}>
      <body className="font-sans">
        <Providers>
          {authed ? (
            <div className="flex h-screen bg-muted">
              <Sidebar />
              <main className="flex-1 overflow-auto">
                <div className="fade-in">{children}</div>
              </main>
            </div>
          ) : (
            <>{children}</>
          )}
        </Providers>
      </body>
    </html>
  );
}
