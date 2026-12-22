"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { marcar } from "./acciones";
import { IconoCheck } from "./Iconos";

/** "+ Cap. 5" sobre la tarjeta de Viendo: marca el próximo capítulo sin entrar a la ficha. */
export function BotonSiguiente({ tvId, temporada, episodio }: { tvId: number; temporada: number; episodio: number }) {
  const router = useRouter();
  const [estado, setEstado] = useState<"listo" | "guardando" | "hecho" | "error">("listo");
  const texto = temporada > 1 ? `T${temporada} · Cap. ${episodio}` : `Cap. ${episodio}`;

  const tocar = async () => {
    if (estado === "guardando") return;
    setEstado("guardando");
    try {
      await marcar(tvId, [{ temporada, episodio }], true);
      setEstado("hecho");
      router.refresh();
    } catch {
      setEstado("error");
    }
  };

  return (
    <button
      className={`boton-siguiente ${estado}`}
      onClick={tocar}
      disabled={estado === "guardando"}
      aria-label={`Marcar como visto: ${texto}`}
    >
      {estado === "hecho" ? <IconoCheck /> : <span aria-hidden="true">+</span>}
      {estado === "error" ? "Reintentar" : texto}
    </button>
  );
}
