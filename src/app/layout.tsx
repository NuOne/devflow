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
            // Page bg is the cream `--bg` token; sidebar shares it so cards
            // inside <main> appear to float on the same canvas.
            <div className="flex h-screen">
              <Sidebar />
              <main className="flex-1 overflow-auto pr-3 pb-3">
                <div className="fade-in h-full">{children}</div>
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
