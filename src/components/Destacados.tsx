import { getParaVos } from "@/lib/paravos";
import { novedadesDeSeguidos } from "@/lib/actores";
import { getEstados } from "@/lib/biblioteca";
import { getVuelven } from "@/lib/vuelven";
import { diasHasta, fechaCorta, hoy } from "@/lib/fechas";
import Link from "next/link";
import { FondoCard, PosterCard } from "./PosterCard";

/** Filas de arriba de Explorar: "Para vos" y "De tus actores". Se cargan aparte, sin demorar la grilla. */
export async function Destacados() {
  const [paraVos, novedades, estados, mapaVuelven] = await Promise.all([
    getParaVos().catch(() => []),
    novedadesDeSeguidos().catch(() => []),
    getEstados().catch(() => new Map()),
    getVuelven().catch(() => new Map()),
  ]);
  const h = hoy();
  // Primero las que tienen fecha (la más cercana primero), después las confirmadas sin fecha.
  const vuelven = [...mapaVuelven.values()].sort(
    (a, b) => (a.fecha ?? "9999").localeCompare(b.fecha ?? "9999")
  );
  if (paraVos.length === 0 && novedades.length === 0 && vuelven.length === 0) return null;

  return (
    <div className="destacados">
      {vuelven.length > 0 && (
        <section className="destacado">
          <div className="destacado-fila">
            <h2 className="destacado-h">Vuelven</h2>
            {vuelven.length > 1 && (
              <Link href="/lista?estado=vista&vuelven=1" className="destacado-mas">
                Ver todos
              </Link>
            )}
          </div>
          <div className={`carrusel carrusel-fondo${vuelven.length === 1 ? " uno" : ""}`}>
            {vuelven.map((v) => (
              <FondoCard
                key={v.serie.id}
                media="tv"
                id={v.serie.id}
                titulo={v.serie.titulo}
                tituloOriginal={v.serie.tituloOriginal}
                fondo={v.serie.fondo}
                poster={v.serie.poster}
                insignia={`Temporada ${v.temporada}`}
                linea={`Temporada ${v.temporada} · ${
                  !v.fecha ? "Sin fecha todavía" : v.fecha > h ? `Vuelve el ${fechaCorta(v.fecha, true)}` : "Ya salió"
                }`}
              />
            ))}
          </div>
        </section>
      )}
      {novedades.length > 0 && (
        <section className="destacado">
          <h2 className="destacado-h">De tus actores</h2>
          <div className={`carrusel carrusel-fondo${novedades.length === 1 ? " uno" : ""}`}>
            {novedades.map((t) => (
              <FondoCard
                key={`${t.media}:${t.id}`}
                media={t.media}
                id={t.id}
                titulo={t.titulo}
                tituloOriginal={t.tituloOriginal}
                fondo={t.fondo}
                poster={t.poster}
                insignia={`★ ${t.actor}`}
                estado={estados.get(`${t.media}:${t.id}`) ?? null}
                linea={cuando(t.fecha, h)}
                conCoreano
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
  return fecha === h ? "Sale hoy" : `Estreno ${fechaCorta(fecha)}`;
}
