"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ESTADO_LABEL, type Estado, type Media } from "@/lib/types";
import { guardar, marcar, quitar } from "./acciones";
import { IconoCheck, IconoMarcador, IconoPlay, IconoX } from "./Iconos";

const ORDEN: Estado[] = ["para_ver", "viendo", "vista", "abandonada"];
const ICONO: Record<Estado, (p: { className?: string }) => JSX.Element> = {
  para_ver: IconoMarcador,
  viendo: IconoPlay,
  vista: IconoCheck,
  abandonada: IconoX,
};

interface Props {
  media: Media;
  id: number;
  estado: Estado | null;
  /** Capítulos ya emitidos que todavía no marqué (solo series). */
  emitidosSinVer?: { temporada: number; episodio: number }[];
}

export function EstadoBotones({ media, id, estado: inicial, emitidosSinVer = [] }: Props) {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado | null>(inicial);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [, startTransition] = useTransition();

  const elegir = async (nuevo: Estado) => {
    if (ocupado || nuevo === estado) return;
    const anterior = estado;
    setEstado(nuevo);
    setError(null);
    setOcupado(true);
    try {
      await guardar(media, id, { estado: nuevo });
      if (
        nuevo === "vista" &&
        emitidosSinVer.length > 0 &&
        window.confirm(`¿Marco también como vistos los ${emitidosSinVer.length} capítulos que faltan?`)
      ) {
        await marcar(id, emitidosSinVer, true);
      }
      startTransition(() => router.refresh());
    } catch (e) {
      setEstado(anterior);
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setOcupado(false);
    }
  };

  const sacar = async () => {
    if (!window.confirm("¿Lo saco de tu lista? Se borran tu nota, reseña y capítulos vistos.")) return;
    const anterior = estado;
    setEstado(null);
    setOcupado(true);
    try {
      await quitar(media, id);
      startTransition(() => router.refresh());
    } catch (e) {
      setEstado(anterior);
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="estado-bloque">
      <div className="estado-botones" role="radiogroup" aria-label="Estado en mi lista">
        {ORDEN.map((e) => {
          const Icono = ICONO[e];
          return (
            <button
              key={e}
              role="radio"
              aria-checked={estado === e}
              className={`estado-boton estado-${e}${estado === e ? " on" : ""}`}
              onClick={() => elegir(e)}
              disabled={ocupado}
            >
              <Icono className="estado-icono" />
              {ESTADO_LABEL[e]}
            </button>
          );
        })}
      </div>
      {estado && (
        <button className="link link-tenue" onClick={sacar} disabled={ocupado}>
          Sacar de mi lista
        </button>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
