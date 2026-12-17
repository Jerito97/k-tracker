"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconoBuscar, IconoX } from "./Iconos";

/** Lupa del encabezado de Mi lista: busca por título (inglés o hangul) en toda la lista. */
export function BuscarLista({ q, volverA }: { q: string; volverA: string }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(Boolean(q));
  const [texto, setTexto] = useState(q);
  const primera = useRef(true);

  // La pestaña elegida puede quedar fuera de la fila (ej: "Mis actores"): la acerco.
  useEffect(() => {
    const on = document.querySelector<HTMLElement>(".pestanas .pestana.on");
    const fila = on?.parentElement;
    if (!on || !fila) return;
    const a = on.getBoundingClientRect();
    const f = fila.getBoundingClientRect();
    fila.scrollLeft += a.left - f.left - (f.width - a.width) / 2;
  });

  useEffect(() => {
    if (primera.current) {
      primera.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      const limpio = texto.trim();
      router.replace(limpio ? `/lista?q=${encodeURIComponent(limpio)}` : volverA, { scroll: false });
    }, 300);
    return () => window.clearTimeout(t);
  }, [texto, router, volverA]);

  return (
    <>
      <button
        className="boton-icono lista-buscar-toggle"
        aria-label={abierto ? "Cerrar búsqueda" : "Buscar en mi lista"}
        onClick={() => {
          if (abierto) setTexto("");
          setAbierto(!abierto);
        }}
      >
        {abierto ? <IconoX /> : <IconoBuscar />}
      </button>
      {abierto && (
        <label className="buscador lista-buscador">
          <IconoBuscar />
          <input
            type="search"
            placeholder="Buscar en mi lista"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            enterKeyHint="search"
            autoCorrect="off"
            autoFocus={!q}
          />
        </label>
      )}
    </>
  );
}
