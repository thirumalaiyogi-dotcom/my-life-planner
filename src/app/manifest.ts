import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "2027 – My Life Planner",
    short_name: "Life Planner",
    description: "Plan Your Life. Build Better Habits. Achieve More.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f5fb",
    theme_color: "#4f46e5",
    id: "/",
    orientation: "portrait",
    categories: ["productivity", "lifestyle"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
