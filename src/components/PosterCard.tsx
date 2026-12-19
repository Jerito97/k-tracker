import Link from "next/link";
import type { Estado, Media } from "@/lib/types";
import { ESTADO_LABEL } from "@/lib/types";
import { decimal } from "@/lib/fechas";
import { IconoChispa, IconoEstrella } from "./Iconos";
import { tamano } from "@/lib/imagenes";

interface Props {
  media: Media;
  id: number;
  titulo: string;
  tituloOriginal?: string | null;
  poster: string | null;
  /** Dato chico debajo del título (ej: "2020" o "Estreno: 15 ene 2026"). */
  linea?: string;
  puntaje?: number | null;
  estado?: Estado | null;
  /** Etiqueta destacada arriba a la izquierda (ej: "3 sin ver"). */
  insignia?: string | null;
  /** "vino" para lo que es mío (capítulos sin ver); rosa por defecto. */
  insigniaTono?: "vino";
  miNota?: number | null;
  /** Por qué tiene buena pinta (ej: "Escrita por quien hizo Mr. Sunshine"). */
  motivo?: string | null;
  /** Capítulos vistos sobre emitidos: muestra la barrita de progreso. */
  progreso?: { vistos: number; emitidos: number } | null;
  prioridad?: boolean;
}

export function hrefTitulo(media: Media, id: number) {
  return `/${media === "tv" ? "serie" : "peli"}/${id}`;
}

export function tieneHangul(s: string | null | undefined) {
  return !!s && /[\uac00-\ud7af]/.test(s);
}

export function tituloCoreano(titulo: string, original?: string | null): string | null {
  return tieneHangul(original) && original !== titulo ? original! : null;
}

export function PosterCard(p: Props) {
  const ko = tituloCoreano(p.titulo, p.tituloOriginal);
  // Con el año solo, todo entra en una fila; con una línea larga el hangul va arriba, aparte.
  const koAparte = ko && (p.linea?.length ?? 0) > 6;
  const pendientes = p.progreso ? Math.max(0, p.progreso.emitidos - p.progreso.vistos) : 0;

  return (
    <Link href={hrefTitulo(p.media, p.id)} className="poster-card">
      <div className="poster-marco">
        {p.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={tamano(p.poster, "w342") ?? ""} alt="" className="poster-img" loading={p.prioridad ? "eager" : "lazy"} decoding="async" />
        ) : (
          <div className="poster-vacio" lang="ko">
            {p.tituloOriginal || p.titulo}
          </div>
        )}

        <div className="poster-arriba">
          <div className="poster-izq">
            {p.estado && (
              <span className={`poster-estado estado-${p.estado}`}>
                <span className="dot" />
                {ESTADO_LABEL[p.estado]}
              </span>
            )}
            {p.insignia && (
              <span className={`poster-insignia${p.insigniaTono ? ` ${p.insigniaTono}` : ""}`}>{p.insignia}</span>
            )}
          </div>
          {p.media === "movie" && <span className="poster-tag">Película</span>}
        </div>
      </div>

      <div className="poster-info">
        <div className="poster-titulo">{p.titulo}</div>
        {koAparte && (
          <div className="poster-ko poster-ko-sola" lang="ko">
            {ko}
          </div>
        )}
        <div className="poster-meta">
          {ko && !koAparte && (
            <span className="poster-ko" lang="ko">
              {ko}
            </span>
          )}
          {p.linea && <span className="poster-linea">{p.linea}</span>}
          {p.miNota != null ? (
            <span className="poster-puntaje mio" title="Mi nota">
              <IconoEstrella /> {p.miNota}
            </span>
          ) : (
            p.puntaje != null && (
              <span className="poster-puntaje" title="Puntaje TMDB">
                <IconoEstrella /> {decimal(p.puntaje)}
              </span>
            )
          )}
        </div>
        {p.motivo && (
          <div className="poster-motivo">
            <IconoChispa />
            <span>{p.motivo}</span>
          </div>
        )}
        {p.progreso && p.progreso.emitidos > 0 && (
          <div className="poster-progreso">
            <span className="poster-barra" aria-hidden="true">
              <span style={{ width: `${Math.min(100, (p.progreso.vistos / p.progreso.emitidos) * 100)}%` }} />
            </span>
            <span>
              {pendientes === 0 ? "Al día" : `${pendientes} ${pendientes === 1 ? "ep. pendiente" : "eps. pendientes"}`}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}

interface FondoProps {
  media: Media;
  id: number;
  titulo: string;
  tituloOriginal?: string | null;
  fondo?: string | null;
  poster: string | null;
  insignia?: string | null;
  estado?: Estado | null;
  linea?: string;
  /** Mostrar el título en hangul antes de la línea. */
  conCoreano?: boolean;
}

/** Tarjeta horizontal (Vuelven, De tus actores): imagen de fondo y el texto abajo. */
export function FondoCard(p: FondoProps) {
  const ko = p.conCoreano ? tituloCoreano(p.titulo, p.tituloOriginal) : null;
  const src = p.fondo ? tamano(p.fondo, "w780") : tamano(p.poster, "w342");
  return (
    <Link href={hrefTitulo(p.media, p.id)} className="fondo-card">
      <div className={`fondo-marco${p.fondo ? "" : " sin-fondo"}`}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" loading="lazy" decoding="async" />
        ) : (
          <div className="poster-vacio" lang="ko">
            {p.tituloOriginal || p.titulo}
          </div>
        )}
        <div className="poster-arriba">
          <div className="poster-izq">
            {p.insignia && <span className="poster-insignia">{p.insignia}</span>}
            {p.estado && (
              <span className={`poster-estado estado-${p.estado}`}>
                <span className="dot" />
                {ESTADO_LABEL[p.estado]}
              </span>
            )}
          </div>
          {p.media === "movie" && <span className="poster-tag">Película</span>}
        </div>
      </div>
      <div className="fondo-titulo">{p.titulo}</div>
      <div className="fondo-meta">
        {ko && <span lang="ko">{ko}</span>}
        {p.linea && <span>{p.linea}</span>}
      </div>
    </Link>
  );
}
