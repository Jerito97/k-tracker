import Link from "next/link";
import type { Estado, Media } from "@/lib/types";
import { ESTADO_LABEL } from "@/lib/types";
import { decimal } from "@/lib/fechas";
import { IconoEstrella } from "./Iconos";
import { tamano } from "@/lib/imagenes";

interface Props {
  media: Media;
  id: number;
  titulo: string;
  tituloOriginal?: string | null;
  poster: string | null;
  /** Línea chica abajo a la izquierda (ej: "Estreno: 15 ene 2026"). */
  linea?: string;
  puntaje?: number | null;
  estado?: Estado | null;
  /** Etiqueta destacada (ej: "3 sin ver"). */
  insignia?: string | null;
  miNota?: number | null;
  prioridad?: boolean;
}

export function hrefTitulo(media: Media, id: number) {
  return `/${media === "tv" ? "serie" : "peli"}/${id}`;
}

export function tieneHangul(s: string | null | undefined) {
  return !!s && /[\uac00-\ud7af]/.test(s);
}

export function PosterCard(p: Props) {
  const ko = tieneHangul(p.tituloOriginal) && p.tituloOriginal !== p.titulo ? p.tituloOriginal : null;

  return (
    <Link href={hrefTitulo(p.media, p.id)} className="poster-card">
      {p.poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={tamano(p.poster, "w342") ?? ""} alt="" className="poster-img" loading={p.prioridad ? "eager" : "lazy"} decoding="async" />
      ) : (
        <div className="poster-vacio" lang="ko">
          {p.tituloOriginal || p.titulo}
        </div>
      )}
      <div className="poster-scrim" />

      <div className="poster-arriba">
        {p.estado ? (
          <span className={`poster-estado estado-${p.estado}`}>
            <span className="dot" />
            {ESTADO_LABEL[p.estado]}
          </span>
        ) : (
          <span />
        )}
        {p.media === "movie" && <span className="poster-tag">Película</span>}
      </div>

      <div className="poster-pie">
        {p.insignia && <span className="poster-insignia">{p.insignia}</span>}
        {ko && (
          <div className="poster-ko" lang="ko">
            {ko}
          </div>
        )}
        <div className={`poster-titulo${ko ? "" : " solo"}`}>{p.titulo}</div>
        <div className="poster-meta">
          <span className="poster-linea">{p.linea}</span>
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
      </div>
    </Link>
  );
}
