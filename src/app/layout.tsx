import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import { SinConexion } from "@/components/SinConexion";

export const metadata: Metadata = {
  title: "Ramyeon · 라면",
  description: "Mi tracker de k-dramas y películas coreanas",
  applicationName: "Ramyeon",
  appleWebApp: { capable: true, title: "Ramyeon", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8efea" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1215" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* Cormorant Garamond para títulos latinos; Noto Serif KR para hangul y texto (Google la sirve en partes). */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- en App Router el layout aplica a todas las páginas */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,600&family=Noto+Serif+KR:wght@400;500;600;700&display=swap"
        />
        <link rel="preconnect" href="https://image.tmdb.org" />
      </head>
      <body>
        <div className="app">{children}</div>
        <BottomNav />
        <SinConexion />
      </body>
    </html>
  );
}
