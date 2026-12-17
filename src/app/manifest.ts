import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ramyeon · 라면",
    short_name: "Ramyeon",
    description: "Mi tracker de k-dramas y películas coreanas",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f8efea",
    theme_color: "#f8efea",
    lang: "es-AR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
