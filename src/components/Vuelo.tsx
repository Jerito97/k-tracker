"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

type ConTransicion = Document & {
  startViewTransition?: (cb: () => Promise<void>) => { ready: Promise<void>; finished: Promise<void> };
};

/** Lo más que espero a que aparezca la ficha; si tarda más, cambia de pantalla sin vuelo. */
const ESPERA_MS = 500;

let tocado: { ruta: string; src: string } | null = null;

/** El póster que acabo de tocar, para mostrarlo mientras carga esa ficha. */
export function posterTocado(ruta: string): string | null {
  return tocado?.ruta === ruta ? tocado.src : null;
}

/**
 * Al tocar un título, su póster vuela hasta la portada de la ficha.
 * Donde el navegador no puede (o pedí menos movimiento), es un link común.
 */
export function Vuelo() {
  const router = useRouter();

  useEffect(() => {
    let volando = false;
    const alTocar = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="/serie/"], a[href^="/peli/"]');
      if (!link) return;
      const ruta = new URL(link.href).pathname;
      const img = link.querySelector("img");
      tocado = img?.currentSrc ? { ruta, src: img.currentSrc } : null;

      const doc = document as ConTransicion;
      if (!img || volando || !doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      e.preventDefault();
      volando = true;
      const raiz = document.documentElement;
      const heroAntes = document.querySelector(".hero");
      img.style.setProperty("view-transition-name", "poster");
      const t = doc.startViewTransition(async () => {
        img.style.removeProperty("view-transition-name");
        raiz.classList.add("volando");
        router.push(ruta);
        const limite = Date.now() + ESPERA_MS;
        while (Date.now() < limite) {
          const hero = document.querySelector(".hero");
          if (hero && hero !== heroAntes && location.pathname === ruta) break;
          await new Promise((r) => setTimeout(r, 16));
        }
      });
      t.ready.catch(() => {});
      t.finished
        .catch(() => {})
        .finally(() => {
          raiz.classList.remove("volando");
          volando = false;
        });
    };
    document.addEventListener("click", alTocar, true);
    return () => document.removeEventListener("click", alTocar, true);
  }, [router]);

  return null;
}
