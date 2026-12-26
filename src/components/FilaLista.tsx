import Link from "next/link";
import { ESTADO_LABEL, type Estado, type Media } from "@/lib/types";
import { tamano } from "@/lib/imagenes";
import { BotonSiguiente } from "./BotonSiguiente";
import { Luz } from "./Luz";
import { hrefTitulo } from "./PosterCard";

export interface Siguiente {
  temporada: number;
  episodio: number;
}

interface Item {
  media: Media;
  id: number;
  titulo: string;
  poster: string | null;
}

/** "el capítulo 7" o "el capítulo 7 de la T2". */
export function nombreCapitulo(s: Siguiente, conTemporada = s.temporada > 1) {
  return `el capítulo ${s.episodio}${conTemporada ? ` de la T${s.temporada}` : ""}`;
}

/** Una serie o peli en renglón: póster chico, por dónde voy y el botón para marcar. */
export function FilaLista({
  t,
  linea,
  estado,
  progreso,
  siguiente,
}: {
  t: Item;
  linea: string;
  /** Solo al buscar, donde se mezclan los estados. */
  estado?: Estado | null;
  progreso?: { vistos: number; emitidos: number } | null;
  siguiente?: Siguiente | null;
}) {
  const faltan = progreso ? progreso.emitidos - progreso.vistos : 0;
  return (
    <li className="fila">
      <Link href={hrefTitulo(t.media, t.id)} className="fila-link">
        {t.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={tamano(t.poster, "w185") ?? ""} alt="" className="fila-poster" loading="lazy" decoding="async" />
        ) : (
          <span className="fila-poster" />
        )}
        <span className="fila-texto">
          <span className="fila-titulo">{t.titulo}</span>
          <span className="fila-linea">{[estado && ESTADO_LABEL[estado], linea].filter(Boolean).join(" · ")}</span>
          {progreso && progreso.emitidos > 0 && (
            <>
              <span className="barra" aria-hidden="true">
                <span style={{ width: `${Math.min(100, (progreso.vistos / progreso.emitidos) * 100)}%` }} />
              </span>
              <span className="fila-linea">
                {faltan > 0 ? `${faltan} ${faltan === 1 ? "pendiente" : "pendientes"}` : "Al día"}
              </span>
            </>
          )}
        </span>
      </Link>
      {siguiente && (
        <BotonSiguiente
          key={`${siguiente.temporada}-${siguiente.episodio}`}
          tvId={t.id}
          temporada={siguiente.temporada}
          episodio={siguiente.episodio}
        />
      )}
    </li>
  );
}

/** Lo primero de Viendo: la última que vi. Si estoy al día, va sin botón de marcar. */
export function TarjetaPrincipal({
  t,
  fondo,
  aviso,
  siguiente,
  progreso,
}: {
  t: Item;
  fondo: string | null;
  aviso: string;
  siguiente: Siguiente | null;
  progreso?: { vistos: number; emitidos: number };
}) {
  const src = fondo ? tamano(fondo, "w780") : tamano(t.poster, "w500");
  return (
    <div className="principal-caja">
      <Luz src={fondo ?? t.poster} clase="principal-luz" />
      <section className="principal">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" className="principal-img" />}
      <Link href={hrefTitulo(t.media, t.id)} className="principal-link">
        <span className="principal-aviso">{aviso}</span>
        <h2 className="principal-titulo">{t.titulo}</h2>
      </Link>
      {siguiente && (
        <BotonSiguiente
          key={`${siguiente.temporada}-${siguiente.episodio}`}
          tvId={t.id}
          temporada={siguiente.temporada}
          episodio={siguiente.episodio}
          grande
        />
      )}
      {progreso && progreso.emitidos > 0 && (
        <span className="principal-avance" aria-hidden="true">
          <span style={{ width: `${Math.min(100, (progreso.vistos / progreso.emitidos) * 100)}%` }} />
        </span>
      )}
      </section>
    </div>
  );
}
