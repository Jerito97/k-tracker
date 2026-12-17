"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconoBarras, IconoBrujula, IconoMarcador } from "./Iconos";

const TABS = [
  {
    href: "/",
    label: "Explorar",
    Icono: IconoBrujula,
    activo: (p: string) => p === "/" || p.startsWith("/serie") || p.startsWith("/peli") || p.startsWith("/persona"),
  },
  { href: "/lista", label: "Mi lista", Icono: IconoMarcador, activo: (p: string) => p.startsWith("/lista") },
  { href: "/stats", label: "Estadísticas", Icono: IconoBarras, activo: (p: string) => p.startsWith("/stats") },
];

export function BottomNav() {
  const pathname = usePathname() || "/";
  if (pathname.startsWith("/entrar")) return null;

  return (
    <nav className="bottom-nav" aria-label="Secciones">
      {TABS.map(({ href, label, Icono, activo }) => {
        const on = activo(pathname);
        return (
          <Link key={href} href={href} className={`bottom-nav-item${on ? " on" : ""}`} aria-current={on ? "page" : undefined}>
            <Icono className="bottom-nav-icono" />
            <span className="bottom-nav-label">{label}</span>
            <span className="bottom-nav-punto" aria-hidden="true" />
          </Link>
        );
      })}
    </nav>
  );
}
