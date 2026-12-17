"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconoCompartir, IconoVolver } from "./Iconos";

export function Volver() {
  const router = useRouter();
  return (
    <button
      className="hero-boton volver"
      aria-label="Volver"
      onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
    >
      <IconoVolver />
    </button>
  );
}

export function Compartir({ titulo }: { titulo: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      className="hero-boton compartir"
      aria-label="Compartir"
      onClick={async () => {
        const url = window.location.href;
        try {
          if (navigator.share) await navigator.share({ title: titulo, url });
          else {
            await navigator.clipboard.writeText(url);
            setCopiado(true);
            window.setTimeout(() => setCopiado(false), 1500);
          }
        } catch {
          /* cancelado */
        }
      }}
    >
      <IconoCompartir />
      {copiado && <span className="copiado">Copiado</span>}
    </button>
  );
}
