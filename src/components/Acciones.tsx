"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ESTADOS, ESTADO_LABEL, type Estado, type Media } from "@/lib/types";
import { fechaCorta } from "@/lib/fechas";
import { guardar, quitar } from "./acciones";
import { IconoCaret, IconoCheck, IconoEstrella, IconoMas, IconoPlay } from "./Iconos";
import { useVistos } from "./Vistos";

interface Props {
  media: Media;
  id: number;
  estado: Estado | null;
  nota: number | null;
  estreno: string | null;
  hoy: string;
}

interface Principal {
  texto: string;
  Icono?: (p: { className?: string }) => JSX.Element;
  /** Sin acción es solo un aviso ("Al día · el 14 sale el 4 ene"). */
  accion?: () => void;
}

/** El botón grande de la ficha (lo que toca hacer ahora) y, abajo, el estado y la nota. */
export function Acciones({ media, id, estado: inicial, nota, estreno, hoy }: Props) {
  const router = useRouter();
  const { siguiente, salio, sinVer, vistos, aplicar, error: errorCapitulos } = useVistos();
  const [estado, setEstado] = useState<Estado | null>(inicial);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [, startTransition] = useTransition();

  const conCambio = async (nuevo: Estado | null, hacer: () => Promise<unknown>) => {
    if (ocupado) return;
    const anterior = estado;
    setEstado(nuevo);
    setError(null);
    setOcupado(true);
    try {
      await hacer();
      startTransition(() => router.refresh());
    } catch (e) {
      setEstado(anterior);
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setOcupado(false);
    }
  };

  const elegir = (nuevo: Estado) => {
    if (nuevo === estado) return;
    conCambio(nuevo, async () => {
      await guardar(media, id, { estado: nuevo });
      if (
        nuevo === "vista" &&
        sinVer.length > 0 &&
        window.confirm(`¿Marco también como vistos los ${sinVer.length} capítulos que faltan?`)
      ) {
        await aplicar(sinVer, true);
      }
    });
  };

  const sacar = () => {
    if (!window.confirm("¿Lo saco de tu lista? Se borran tu nota, reseña y capítulos vistos.")) return;
    conCambio(null, () => quitar(media, id));
  };

  const irANota = () => document.getElementById("mi-nota")?.scrollIntoView({ behavior: "smooth", block: "center" });

  const principal = ((): Principal | null => {
    if (!estado) return { texto: "Para ver", Icono: IconoMas, accion: () => elegir("para_ver") };
    if (estado === "abandonada") return { texto: "Retomarla", Icono: IconoPlay, accion: () => elegir("viendo") };

    // Capítulos: solo si la vengo siguiendo por capítulos (una Vista cargada de una no tiene ninguno marcado).
    if (siguiente && (estado !== "vista" || vistos.size > 0)) {
      if (salio(siguiente)) {
        const cap = `capítulo ${siguiente.episodio}${siguiente.temporada > 1 ? ` de la T${siguiente.temporada}` : ""}`;
        return {
          texto: `Marcar ${cap}`,
          Icono: IconoCheck,
          accion: () => {
            if (estado === "para_ver") setEstado("viendo");
            aplicar([siguiente], true);
          },
        };
      }
      const cuando = siguiente.fecha ? `sale el ${fechaCorta(siguiente.fecha, true)}` : "todavía sin fecha";
      if (estado === "para_ver") return { texto: `En tu lista · ${cuando}` };
      if (estado === "viendo") return { texto: `Al día · el ${siguiente.episodio} ${cuando}` };
    }
    if (estado === "vista") return nota == null ? { texto: "Ponerle nota", Icono: IconoEstrella, accion: irANota } : null;
    if (estreno && estreno > hoy) return { texto: `En tu lista · sale el ${fechaCorta(estreno, true)}` };
    return { texto: "Marcar como vista", Icono: IconoCheck, accion: () => elegir("vista") };
  })();

  return (
    <div className="acciones">
      {principal &&
        (principal.accion ? (
          <button className="boton boton-grande" onClick={principal.accion} disabled={ocupado}>
            {principal.Icono && <principal.Icono className="boton-svg" />}
            {principal.texto}
          </button>
        ) : (
          <p className="acciones-aviso">{principal.texto}</p>
        ))}
      <div className="acciones-fila">
        <label className={`boton boton-suave con-select${estado ? ` estado-${estado}` : ""}`}>
          {estado && <span className="dot" />}
          {estado ? ESTADO_LABEL[estado] : "Otro estado"}
          <IconoCaret className="pill-caret" />
          <select
            aria-label="Estado en mi lista"
            value={estado ?? ""}
            disabled={ocupado}
            onChange={(e) => (e.target.value === "sacar" ? sacar() : elegir(e.target.value as Estado))}
          >
            {!estado && (
              <option value="" disabled>
                Elegí un estado
              </option>
            )}
            {ESTADOS.map((e) => (
              <option key={e} value={e}>
                {ESTADO_LABEL[e]}
              </option>
            ))}
            {estado && <option value="sacar">Sacar de mi lista</option>}
          </select>
        </label>
        <button className="boton boton-suave" onClick={irANota}>
          {nota != null ? (
            <>
              <IconoEstrella className="boton-svg estrella-mia" /> Mi nota: {nota}
            </>
          ) : (
            "Mi nota"
          )}
        </button>
      </div>
      {(error || errorCapitulos) && <p className="error">{error || errorCapitulos}</p>}
    </div>
  );
}
