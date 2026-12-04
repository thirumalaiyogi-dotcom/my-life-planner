import type { Metadata, Viewport } from "next";
import { Noto_Sans_Tamil, Plus_Jakarta_Sans } from "next/font/google";
import { LangProvider } from "@/lib/i18n";
import SWRegister from "@/components/SWRegister";
import { THEME_SCRIPT, ThemeSync } from "@/lib/theme";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const tamil = Noto_Sans_Tamil({ variable: "--font-tamil", subsets: ["tamil"], weight: ["400", "500", "600", "700", "800"] });

// iPhone splash screens made by scripts/make-icons.mjs: [css width, css height, pixel ratio]
const SPLASH = [[430, 932, 3], [393, 852, 3], [390, 844, 3], [428, 926, 3], [414, 896, 3], [375, 812, 3], [414, 896, 2], [375, 667, 2], [320, 568, 2]];

export const metadata: Metadata = {
  title: "2027 – My Life Planner",
  description: "Plan Your Life. Build Better Habits. Achieve More.",
  applicationName: "My Life Planner",
  appleWebApp: {
    capable: true,
    title: "Life Planner",
    statusBarStyle: "default",
    startupImage: SPLASH.map(([w, h, r]) => ({
      url: `/splash/splash-${w * r}x${h * r}.png`,
      media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)`,
    })),
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f5fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0e1a" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${jakarta.variable} ${tamil.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full font-sans"><LangProvider>{children}</LangProvider><SWRegister /><ThemeSync /></body>
    </html>
  );
}
