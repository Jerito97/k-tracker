import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Noto_Serif_KR } from "next/font/google";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import { Vuelo } from "@/components/Vuelo";
import { AvisoTerminada } from "@/components/AvisoTerminada";
import { SinConexion } from "@/components/SinConexion";

// Las fuentes se sirven desde la propia app (next/font): sin pedir CSS a Google
// en cada visita ni bloquear el primer dibujado de la pantalla.
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--fuente-cormorant",
});
const notoKr = Noto_Serif_KR({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--fuente-noto-kr",
});

export const metadata: Metadata = {
  title: "Ramyeon · 라면",
  description: "Mi tracker de k-dramas y películas coreanas",
  applicationName: "Ramyeon",
  appleWebApp: { capable: true, title: "Ramyeon", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/ramyeon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/ramyeon-apple-180.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf4f0" },
    { media: "(prefers-color-scheme: dark)", color: "#170f12" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${cormorant.variable} ${notoKr.variable}`}>
      <head>
        <link rel="preconnect" href="https://image.tmdb.org" />
      </head>
      <body>
        <div className="app">{children}</div>
        <BottomNav />
        <SinConexion />
        <AvisoTerminada />
        <Vuelo />
      </body>
    </html>
  );
}
