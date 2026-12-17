"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Media } from "@/lib/types";
import { fechaCorta } from "@/lib/fechas";
import { cambiarTerminado } from "./acciones";
import { IconoCalendario } from "./Iconos";

/** "Terminada el 16 dic 2026 · Cambiar": por si la marqué como Vista días después de verla. */
export function FechaVista({ media, id, dia, hoy }: { media: Media; id: number; dia: string; hoy: string }) {
  const router = useRouter();
  const [valor, setValor] = useState(dia);
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();

  const cambiar = async (nuevo: string) => {
    if (!nuevo || nuevo === valor) return;
    const anterior = valor;
    setValor(nuevo);
    setError(null);
    try {
      await cambiarTerminado(media, id, nuevo);
      startTransition(() => router.refresh());
    } catch (e) {
      setValor(anterior);
      setError(e instanceof Error ? e.message : "No se pudo guardar");
    }
  };

  return (
    <div className="fecha-vista">
      <IconoCalendario className="fecha-vista-icono" />
      <span>
        {media === "tv" ? "Terminada" : "Vista"} el <strong>{fechaCorta(valor)}</strong>
      </span>
      <label className="link fecha-vista-cambiar">
        {guardando ? "Guardando…" : "Cambiar"}
        <input
          type="date"
          value={valor}
          max={hoy}
          min="1990-01-01"
          aria-label="Fecha en que la terminé"
          onChange={(e) => cambiar(e.target.value)}
        />
      </label>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
