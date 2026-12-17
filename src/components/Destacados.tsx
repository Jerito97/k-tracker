import { getParaVos } from "@/lib/paravos";
import { novedadesDeSeguidos } from "@/lib/actores";
import { getEstados } from "@/lib/biblioteca";
import { diasHasta, fechaCorta, hoy } from "@/lib/fechas";
import { PosterCard } from "./PosterCard";

/** Filas de arriba de Explorar: "Para vos" y "De tus actores". Se cargan aparte, sin demorar la grilla. */
export async function Destacados() {
  const [paraVos, novedades, estados] = await Promise.all([
    getParaVos().catch(() => []),
    novedadesDeSeguidos().catch(() => []),
    getEstados().catch(() => new Map()),
  ]);
  if (paraVos.length === 0 && novedades.length === 0) return null;
  const h = hoy();

  return (
    <div className="destacados">
      {novedades.length > 0 && (
        <section className="destacado">
          <h2 className="destacado-h">De tus actores</h2>
          <div className="carrusel carrusel-chico">
            {novedades.map((t) => (
              <PosterCard
                key={`${t.media}:${t.id}`}
                media={t.media}
                id={t.id}
                titulo={t.titulo}
                tituloOriginal={t.tituloOriginal}
                poster={t.poster}
                estado={estados.get(`${t.media}:${t.id}`) ?? null}
                insignia={`★ ${t.actor}`}
                linea={cuando(t.fecha, h)}
              />
            ))}
          </div>
        </section>
      )}
      {paraVos.length > 0 && (
        <section className="destacado">
          <h2 className="destacado-h">Para vos</h2>
          <div className="carrusel carrusel-chico">
            {paraVos.map((t) => (
              <PosterCard
                key={`${t.media}:${t.id}`}
                media={t.media}
                id={t.id}
                titulo={t.titulo}
                tituloOriginal={t.tituloOriginal}
                poster={t.poster}
                linea={`Por ${t.por}`}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function cuando(fecha: string, h: string): string {
  if (fecha > h) {
    const d = diasHasta(fecha);
    if (d === 1) return "Sale mañana";
    return d < 30 ? `En ${d} días` : `Sale el ${fechaCorta(fecha, true)}`;
  }
  return fecha === h ? "Sale hoy" : `Salió el ${fechaCorta(fecha)}`;
}
