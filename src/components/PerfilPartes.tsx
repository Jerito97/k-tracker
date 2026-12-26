import Link from "next/link";
import type { ConNota } from "@/lib/perfil";
import { tamano } from "@/lib/imagenes";
import { hrefTitulo } from "./PosterCard";

/* Lo que comparten mi perfil y el de cada persona. */

/** Mosaico de pósters con el nombre abajo. Sin pósters suficientes, solo el nombre. */
export function PortadaPerfil({
  nombre,
  linea,
  posters,
  boton,
}: {
  nombre: string;
  linea: React.ReactNode;
  posters: string[];
  boton: React.ReactNode;
}) {
  return (
    <header className={`perfil-header${posters.length ? " con-mosaico" : ""}${posters.length === 4 ? " una-fila" : ""}`}>
      {posters.length > 0 && (
        <div className="perfil-mosaico" aria-hidden="true">
          <div>
            {posters.map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p} src={tamano(p, "w342") ?? ""} alt="" decoding="async" />
            ))}
          </div>
        </div>
      )}
      {boton}
      <h1>{nombre}</h1>
      <p>{linea}</p>
    </header>
  );
}

/** La mejor puntuada en grande y hasta cuatro más al lado. */
export function MejoresNotas({ titulo, mejores }: { titulo: string; mejores: ConNota[] }) {
  if (mejores.length === 0) return null;
  const [primera, ...resto] = mejores;
  return (
    <section>
      <h2 className="seccion-h">{titulo}</h2>
      <div className="mejores">
        <Mejor t={primera} grande />
        {resto.length > 0 && (
          <div className="mejores-resto">
            {resto.map((t) => (
              <Mejor key={`${t.media}:${t.id}`} t={t} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Mejor({ t, grande = false }: { t: ConNota; grande?: boolean }) {
  return (
    <Link href={hrefTitulo(t.media, t.id)} className={`mejor${grande ? " mejor-grande" : ""}`}>
      <span className="mejor-poster">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {t.poster && <img src={tamano(t.poster, grande ? "w500" : "w342") ?? ""} alt="" decoding="async" />}
      </span>
      <span className="mejor-pie">
        <span className="mejor-titulo">{t.titulo}</span>
        <b>{t.nota}</b>
      </span>
    </Link>
  );
}
