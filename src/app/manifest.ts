import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "2027 – My Life Planner",
    short_name: "Life Planner",
    description: "Plan Your Life. Build Better Habits. Achieve More.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffc93c",
    theme_color: "#ffc93c",
    id: "/",
    orientation: "portrait",
    categories: ["productivity", "lifestyle"],
    // Long-press the app icon (Android) for these.
    shortcuts: [
      { name: "செலவு சேர் · Add expense", short_name: "செலவு சேர்", url: "/?add=expense", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "வேலை சேர் · Add task", short_name: "வேலை சேர்", url: "/?add=task", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "தண்ணீர் +1 · Water +1", short_name: "தண்ணீர் +1", url: "/?add=water", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
