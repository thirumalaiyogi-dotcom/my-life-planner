import type { Metadata, Viewport } from "next";
import { Noto_Sans_Tamil, Plus_Jakarta_Sans } from "next/font/google";
import { LangProvider } from "@/lib/i18n";
import SWRegister from "@/components/SWRegister";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const tamil = Noto_Sans_Tamil({ variable: "--font-tamil", subsets: ["tamil"], weight: ["400", "500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: "2027 – My Life Planner",
  description: "Plan Your Life. Build Better Habits. Achieve More.",
  applicationName: "My Life Planner",
  appleWebApp: { capable: true, title: "Life Planner", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#4f46e5" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} ${tamil.variable} h-full antialiased`}>
      <body className="min-h-full font-sans"><LangProvider>{children}</LangProvider><SWRegister /></body>
    </html>
  );
}
