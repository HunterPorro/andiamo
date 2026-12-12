import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Andiamo",
    short_name: "Andiamo",
    description: "Plan a group trip without the group chat.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f6f2",
    theme_color: "#15233a",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
