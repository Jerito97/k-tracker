import Link from "next/link";
import type { Estado, Media } from "@/lib/types";
import { ESTADO_LABEL } from "@/lib/types";
import { decimal } from "@/lib/fechas";

interface Props {
  media: Media;
  id: number;
  titulo: string;
  tituloOriginal?: string | null;
  poster: string | null;
  /** Línea chica debajo del título (fecha, año, etc). */
  linea?: string;
  puntaje?: number | null;
  estado?: Estado | null;
  /** Etiqueta destacada arriba (ej: "3 sin ver"). */
  insignia?: string | null;
  miNota?: number | null;
  prioridad?: boolean;
}

export function hrefTitulo(media: Media, id: number) {
  return `/${media === "tv" ? "serie" : "peli"}/${id}`;
}

function tieneHangul(s: string | null | undefined) {
  return !!s && /[\uac00-\ud7af]/.test(s);
}

export function PosterCard(p: Props) {
  return (
    <Link href={hrefTitulo(p.media, p.id)} className="poster-card">
      <div className="poster-frame">
        {p.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.poster}
            alt=""
            className="poster-img"
            loading={p.prioridad ? "eager" : "lazy"}
            decoding="async"
          />
        ) : (
          <div className="poster-vacio" lang="ko">
            {p.tituloOriginal || p.titulo}
          </div>
        )}
        <div className="poster-scrim" />

        {p.puntaje != null && <span className="poster-puntaje">★ {decimal(p.puntaje)}</span>}

        <div className="poster-pie">
          {p.insignia && <span className="poster-insignia">{p.insignia}</span>}
          {tieneHangul(p.tituloOriginal) && p.tituloOriginal !== p.titulo && (
            <div className="poster-ko" lang="ko">
              {p.tituloOriginal}
            </div>
          )}
          <div className="poster-titulo">{p.titulo}</div>
          <div className="poster-meta">
            {p.media === "movie" && <span className="poster-tag">Película</span>}
            {p.linea && <span>{p.linea}</span>}
          </div>
        </div>

        {(p.estado || p.miNota != null) && (
          <div className={`poster-estado estado-${p.estado ?? "nada"}`}>
            {p.estado && <span className="dot" />}
            {p.estado && ESTADO_LABEL[p.estado]}
            {p.miNota != null && <b>{p.miNota}</b>}
          </div>
        )}
      </div>
    </Link>
  );
}
