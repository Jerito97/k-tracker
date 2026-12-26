"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { marcar } from "./acciones";
import { IconoCheck } from "./Iconos";

interface Props {
  tvId: number;
  temporada: number;
  episodio: number;
  /** Botón ancho con texto; si no, un círculo con la tilde. */
  grande?: boolean;
}

/** Marca el próximo capítulo desde Viendo, sin entrar a la ficha. */
export function BotonSiguiente({ tvId, temporada, episodio, grande }: Props) {
  const router = useRouter();
  const [estado, setEstado] = useState<"listo" | "guardando" | "hecho" | "error">("listo");
  const [, startTransition] = useTransition();
  const texto = `capítulo ${episodio}${temporada > 1 ? ` de la T${temporada}` : ""}`;

  const tocar = async () => {
    if (estado === "guardando" || estado === "hecho") return;
    setEstado("guardando");
    try {
      await marcar(tvId, [{ temporada, episodio }], true);
      setEstado("hecho");
      startTransition(() => router.refresh());
    } catch {
      setEstado("error");
    }
  };

  return (
    <button
      className={`${grande ? "boton boton-claro" : "boton-tilde"} ${estado}`}
      onClick={tocar}
      disabled={estado === "guardando"}
      aria-label={estado === "error" ? `No se pudo guardar. Reintentar: ${texto}` : `Marcar como visto: ${texto}`}
    >
      {!grande && estado === "error" ? <span aria-hidden="true">!</span> : <IconoCheck className="boton-svg" />}
      {grande && (estado === "error" ? "Reintentar" : estado === "hecho" ? "Marcado" : `Marcar ${texto}`)}
    </button>
  );
}
