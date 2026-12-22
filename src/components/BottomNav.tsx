"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EVENTO_CAPITULOS } from "./acciones";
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

/** Cada cuánto, como mucho, vuelve a preguntar si hoy sale algo. */
const ESPERA_MS = 15_000;

export function BottomNav() {
  const pathname = usePathname() || "/";
  const hoySale = useHoySale(pathname);
  if (pathname.startsWith("/entrar")) return null;

  return (
    <nav className="bottom-nav" aria-label="Secciones">
      {TABS.map(({ href, label, Icono, activo }) => {
        const on = activo(pathname);
        const aviso = href === "/lista" && hoySale > 0;
        return (
          <Link
            key={href}
            href={href}
            className={`bottom-nav-item${on ? " on" : ""}`}
            aria-current={on ? "page" : undefined}
            aria-label={aviso ? `${label}: hoy sale un capítulo de lo que estás viendo` : undefined}
          >
            <span className="bottom-nav-icono-caja">
              <Icono className="bottom-nav-icono" />
              {aviso && <span className="bottom-nav-aviso" aria-hidden="true" />}
            </span>
            <span className="bottom-nav-label">{label}</span>
            <span className="bottom-nav-punto" aria-hidden="true" />
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Cuántos capítulos de lo que estoy viendo salen hoy y no vi. Pregunta al abrir
 * la app, al volver a ella y al cambiar de pantalla (como mucho cada 15 s).
 */
function useHoySale(pathname: string): number {
  const [n, setN] = useState(0);
  const ultima = useRef(0);

  useEffect(() => {
    if (pathname.startsWith("/entrar")) return;
    const preguntar = () => {
      if (Date.now() - ultima.current < ESPERA_MS) return;
      ultima.current = Date.now();
      fetch("/api/hoy")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setN(Number(d.capitulos) || 0))
        .catch(() => {});
    };
    preguntar();
    const alVolver = () => document.visibilityState === "visible" && preguntar();
    const alMarcar = () => {
      ultima.current = 0;
      preguntar();
    };
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener(EVENTO_CAPITULOS, alMarcar);
    return () => {
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener(EVENTO_CAPITULOS, alMarcar);
    };
  }, [pathname]);

  return n;
}
