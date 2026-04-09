import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Multi-Bilan SafeCaise",
    short_name: "Multi-Bilan",
    description: "Application de suivi de caisse quotidienne, optimisee mobile.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f4f0",
    theme_color: "#f61500",
    lang: "fr",
    icons: [
      {
        src: "/next.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
