"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconoBuscar, IconoX } from "./Iconos";

/** Lupa del encabezado de Mi lista: busca por título (inglés o hangul) en toda la lista. */
export function BuscarLista({ q, volverA }: { q: string; volverA: string }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(Boolean(q));
  const [texto, setTexto] = useState(q);
  // Solo navega cuando cambia lo escrito: cambiar de pestaña no tiene que disparar nada.
  const destino = useRef(volverA);
  destino.current = volverA;
  const buscado = useRef(q);

  useEffect(() => {
    const limpio = texto.trim();
    if (limpio === buscado.current) return;
    const t = window.setTimeout(() => {
      buscado.current = limpio;
      router.replace(limpio ? `/lista?q=${encodeURIComponent(limpio)}` : destino.current, { scroll: false });
    }, 300);
    return () => window.clearTimeout(t);
  }, [texto, router]);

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
