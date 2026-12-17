import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ilgi · 일기",
    short_name: "Ilgi",
    description: "Mi diario de k-dramas y películas coreanas",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0d0b0c",
    theme_color: "#0d0b0c",
    lang: "es-AR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
