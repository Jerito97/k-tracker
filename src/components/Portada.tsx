import Link from "next/link";
import { cuandoSale, getPortada } from "@/lib/portada";
import { tamano } from "@/lib/imagenes";
import type { TituloResumen } from "@/lib/types";
import { Luz } from "./Luz";
import { AgregarParaVer } from "./AgregarParaVer";
import { hrefTitulo, tituloCoreano } from "./PosterCard";

/** Título recomendado, a pantalla casi completa, arriba de Explorar. */
export async function Portada({ respaldo }: { respaldo: TituloResumen[] }) {
  const p = await getPortada(respaldo).catch(() => null);
  if (!p) return null;
  const { titulo: t } = p;
  const ko = tituloCoreano(t.titulo, t.tituloOriginal);
  const href = hrefTitulo(t.media, t.id);
  return (
    <section className="portada" aria-label={`Recomendación de hoy: ${t.titulo}`}>
      <Luz src={t.poster} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={tamano(t.poster, "w780") ?? ""} alt="" className="portada-img" fetchPriority="high" />
      <div className="portada-velo" />
      <div className="portada-texto">
        <p className="portada-motivo">{p.motivo}</p>
        <h2 className="portada-titulo">
          <Link href={href}>{t.titulo}</Link>
        </h2>
        <p className="portada-meta">
          {[ko, cuandoSale(t.fecha), p.generos.join(", ") || (t.media === "movie" ? "Película" : "")]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div className="portada-botones">
          <AgregarParaVer media={t.media} id={t.id} />
          <Link href={href} className="boton boton-suave">
            Ver ficha
          </Link>
        </div>
      </div>
    </section>
  );
}

export function PortadaCargando() {
  return <div className="portada portada-cargando" aria-hidden="true" />;
}
