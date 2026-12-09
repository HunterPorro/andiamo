import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Andiamo",
    short_name: "Andiamo",
    description: "Plan a group trip without the group chat.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f6f8",
    theme_color: "#003580",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
