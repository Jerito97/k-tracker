import Link from "next/link";
import type { Estado, Media } from "@/lib/types";
import { ESTADO_LABEL } from "@/lib/types";
import { decimal } from "@/lib/fechas";
import { IconoCheck, IconoChispa, IconoEstrella, IconoMarcador, IconoPlay, IconoX } from "./Iconos";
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
  /** Lo que la destaca, en color debajo del póster (ej: "T2 confirmada", "Con IU"). */
  insignia?: string | null;
  miNota?: number | null;
  /** Por qué tiene buena pinta (ej: "Escrita por quien hizo Mr. Sunshine"). */
  motivo?: string | null;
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

        {p.estado && <MarcaEstado estado={p.estado} />}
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
          {p.media === "movie" && <span className="poster-tag">Peli</span>}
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
        {p.insignia && <div className="poster-insignia">{p.insignia}</div>}
        {p.motivo && (
          <div className="poster-motivo">
            <IconoChispa />
            <span>{p.motivo}</span>
          </div>
        )}
      </div>
    </Link>
  );
}

const ICONO_ESTADO = { para_ver: IconoMarcador, viendo: IconoPlay, vista: IconoCheck, abandonada: IconoX };

/** Circulito en la esquina del póster: ya está en mi lista. No tapa la imagen. */
function MarcaEstado({ estado }: { estado: Estado }) {
  const Icono = ICONO_ESTADO[estado];
  return (
    <span className={`marca-estado estado-${estado}`} role="img" aria-label={ESTADO_LABEL[estado]}>
      <Icono />
    </span>
  );
}

interface FondoProps {
  media: Media;
  id: number;
  titulo: string;
  tituloOriginal?: string | null;
  fondo?: string | null;
  poster: string | null;
  estado?: Estado | null;
  linea?: string;
}

/** Tarjeta horizontal (Vuelven, De tus actores): imagen de fondo y el texto abajo. */
export function FondoCard(p: FondoProps) {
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
        {p.estado && <MarcaEstado estado={p.estado} />}
      </div>
      <div className="fondo-titulo">{p.titulo}</div>
      {p.linea && <div className="fondo-meta">{p.linea}</div>}
    </Link>
  );
}
