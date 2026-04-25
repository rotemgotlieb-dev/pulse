import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/layout/Sidebar";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { SidebarProvider } from "@/components/layout/SidebarContext";
import { MainContent } from "@/components/layout/MainContent";
import { AskPulse } from "@/components/ai/AskPulse";

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pulse — AI UX Intelligence",
  description:
    "AI-powered UX analytics that diagnoses why users struggle and generates design recommendations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={jetbrainsMono.variable} suppressHydrationWarning>
      <head>
        {/* General Sans loaded via Fontshare CDN link — next/font doesn't support Fontshare */}
        <link
          href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600,700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        <ThemeProvider>
          <SidebarProvider>
            <div className="flex min-h-screen">
              <Sidebar />
              <MainContent>{children}</MainContent>
            </div>
            <AskPulse />
          </SidebarProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
