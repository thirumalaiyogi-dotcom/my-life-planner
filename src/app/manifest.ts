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
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
