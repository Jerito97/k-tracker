"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Explorar", ko: "탐색", activo: (p: string) => p === "/" || p.startsWith("/serie") || p.startsWith("/peli") },
  { href: "/lista", label: "Mi lista", ko: "목록", activo: (p: string) => p.startsWith("/lista") },
  { href: "/stats", label: "Estadísticas", ko: "기록", activo: (p: string) => p.startsWith("/stats") },
];

export function BottomNav() {
  const pathname = usePathname() || "/";
  if (pathname.startsWith("/entrar")) return null;

  return (
    <nav className="bottom-nav" aria-label="Secciones">
      {TABS.map((t) => {
        const on = t.activo(pathname);
        return (
          <Link key={t.href} href={t.href} className={`bottom-nav-item${on ? " on" : ""}`} aria-current={on ? "page" : undefined}>
            <span className="bottom-nav-ko" lang="ko">{t.ko}</span>
            <span className="bottom-nav-label">{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
