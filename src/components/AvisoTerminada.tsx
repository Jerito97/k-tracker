"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EVENTO_TERMINADA } from "./acciones";

const DURA_MS = 8000;

/** Al marcar el último capítulo la serie pasa sola a Vistas: lo cuenta y ofrece ponerle nota. */
export function AvisoTerminada() {
  const [serie, setSerie] = useState<{ id: number; titulo: string } | null>(null);

  useEffect(() => {
    let reloj: ReturnType<typeof setTimeout>;
    const alTerminar = (e: Event) => {
      setSerie((e as CustomEvent<{ id: number; titulo: string }>).detail);
      clearTimeout(reloj);
      reloj = setTimeout(() => setSerie(null), DURA_MS);
    };
    window.addEventListener(EVENTO_TERMINADA, alTerminar);
    return () => {
      clearTimeout(reloj);
      window.removeEventListener(EVENTO_TERMINADA, alTerminar);
    };
  }, []);

  if (!serie) return null;
  return (
    <div className="terminada" role="status">
      <span>
        Terminaste <strong>{serie.titulo}</strong>. Ya está en Vistas.
      </span>
      <Link href={`/serie/${serie.id}#mi-nota`} onClick={() => setSerie(null)}>
        Ponerle nota
      </Link>
    </div>
  );
}
