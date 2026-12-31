"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EVENTO_CAPITULOS } from "./acciones";
import { CLAVE_AMIGOS } from "./sesion";
import { IconoAmigos, IconoBrujula, IconoMarcador, IconoPersona } from "./Iconos";

const TABS = [
  {
    href: "/",
    label: "Explorar",
    Icono: IconoBrujula,
    activo: (p: string) => p === "/" || p.startsWith("/serie") || p.startsWith("/peli") || p.startsWith("/persona"),
  },
  { href: "/lista", label: "Mi lista", Icono: IconoMarcador, activo: (p: string) => p.startsWith("/lista") },
  { href: "/amigos", label: "Amigos", Icono: IconoAmigos, activo: (p: string) => p.startsWith("/amigos") },
  { href: "/perfil", label: "Perfil", Icono: IconoPersona, activo: (p: string) => p.startsWith("/perfil") || p.startsWith("/cuenta") },
];

/** Cada cuánto, como mucho, vuelve a preguntar si hoy sale algo. */
const ESPERA_MS = 15_000;

export function BottomNav() {
  const pathname = usePathname() || "/";
  const { hoySale, amigos } = useAvisos(pathname);
  if (pathname.startsWith("/entrar") || pathname.startsWith("/resumen") || pathname === "/adn") return null;

  return (
    <nav className="bottom-nav" aria-label="Secciones">
      {TABS.filter((t) => t.href !== "/amigos" || amigos || pathname.startsWith("/amigos")).map(({ href, label, Icono, activo }) => {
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
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Cuántos capítulos de lo que estoy viendo salen hoy y no vi. Pregunta al abrir
 * la app, al volver a ella y al cambiar de pantalla (como mucho cada 15 s).
 * De paso dice si hay alguien más anotado; se recuerda para que la pestaña
 * Amigos no aparezca de golpe cada vez.
 */
function useAvisos(pathname: string): { hoySale: number; amigos: boolean } {
  const [n, setN] = useState(0);
  const [amigos, setAmigos] = useState(false);
  const ultima = useRef(0);

  useEffect(() => {
    if (pathname.startsWith("/entrar")) return;
    try {
      if (localStorage.getItem(CLAVE_AMIGOS)) setAmigos(true);
    } catch {
      /* sin almacenamiento: espera la respuesta */
    }
    const preguntar = () => {
      if (Date.now() - ultima.current < ESPERA_MS) return;
      ultima.current = Date.now();
      fetch("/api/hoy")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!d) return;
          setN(Number(d.capitulos) || 0);
          setAmigos(Boolean(d.amigos));
          if (d.amigos) localStorage.setItem(CLAVE_AMIGOS, "1");
          else localStorage.removeItem(CLAVE_AMIGOS);
        })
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

  return { hoySale: n, amigos };
}
