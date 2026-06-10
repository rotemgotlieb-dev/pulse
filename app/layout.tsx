import type { Metadata } from "next";
import { Geist, Geist_Mono, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono-display",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pulse · Living UX Observatory",
  description:
    "A living friction observatory: a real-time heatmap that pulses across your product's UI, with AI diagnoses one hover away.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${geist.variable} ${geistMono.variable} ${jetbrainsMono.variable}`}
      // The inline <script> in <head> flips data-theme on the html element
      // before React hydrates, which produces a hydration mismatch warning
      // ("server rendered data-theme=light, client says dark"). The
      // mismatch is the whole point of the pre-hydration flip, so we
      // suppress the warning on this single element. Standard pattern for
      // homegrown themes; no behavior change.
      suppressHydrationWarning
    >
      <head>
        {/*
          Pre-hydration theme application. Reads pulse_theme from
          localStorage and stamps data-theme on <html> before React
          hydrates so the first paint matches the user's last choice
          (no flash of wrong theme on reload). Homegrown per the
          preserve-homegrown-systems rule (no next-themes).
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('pulse_theme');if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="paper-rise">{children}</body>
    </html>
  );
}
