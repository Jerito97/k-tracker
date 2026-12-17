import Link from "next/link";
import { tamano } from "@/lib/imagenes";
import { getStats } from "@/lib/biblioteca";
import { hrefTitulo } from "@/components/PosterCard";
import { IconoCalendario, IconoClaqueta, IconoEstrella, IconoFuego, IconoReloj, SkylineSeul } from "@/components/Iconos";
import { SelectorPeriodo } from "@/components/SelectorPeriodo";
import { decimal } from "@/lib/fechas";

export const dynamic = "force-dynamic";

function horas(minutos: number) {
  const h = minutos / 60;
  if (h === 0) return "0";
  return h >= 10 ? Math.round(h).toLocaleString("es-AR") : h.toLocaleString("es-AR", { maximumFractionDigits: 1 });
}

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

function nombreMes(yyyymm: string) {
  return MESES[Number(yyyymm.slice(5, 7)) - 1] ?? yyyymm;
}

/** Tope "redondo" para el eje y, con 4 divisiones. */
function escala(max: number) {
  const paso = Math.max(1, Math.ceil(max / 4));
  return { tope: paso * 4, marcas: [4, 3, 2, 1, 0].map((i) => i * paso) };
}

export default async function Estadisticas({ searchParams }: { searchParams: { periodo?: string } }) {
  const pedido = Number(searchParams.periodo);
  const periodo = Number.isInteger(pedido) && pedido > 1900 ? pedido : null;
  const s = await getStats(periodo ?? undefined);
  const { tope, marcas } = escala(Math.max(1, ...s.porAnio.map((a) => a.cantidad)));
  const diff = s.promedio.mio != null && s.promedio.tmdb != null ? s.promedio.mio - s.promedio.tmdb : null;
  const anios = periodo && !s.anios.includes(periodo) ? [periodo, ...s.anios] : s.anios;

  return (
    <>
      <header className="pagina-header con-skyline">
        <SkylineSeul className="skyline" />
        <p className="pagina-marca">Ramyeon</p>
        <h1 className="pagina-titulo">Mis estadísticas</h1>
        <div className="pagina-fila">
          <p className="pagina-sub">{periodo ? `Mi ${periodo} de k-dramas y películas` : "Mis k-dramas y películas"}</p>
          <SelectorPeriodo anios={anios} actual={periodo} />
        </div>
      </header>

      <main className="stats">
        <section className="tiles">
          <div className="tile">
            <IconoClaqueta className="tile-icono" />
            <div>
              <span className="tile-label">Títulos vistos</span>
              <span className="tile-valor">{s.vistas.total}</span>
              <span className="tile-sub">
                {s.vistas.series} {s.vistas.series === 1 ? "serie" : "series"} · {s.vistas.pelis}{" "}
                {s.vistas.pelis === 1 ? "peli" : "pelis"}
              </span>
            </div>
          </div>
          <div className="tile">
            <IconoReloj className="tile-icono" />
            <div>
              <span className="tile-label">Horas vistas</span>
              <span className="tile-valor">
                {horas(s.minutos)} <small>h</small>
              </span>
              <span className="tile-sub">{s.capitulos.toLocaleString("es-AR")} capítulos</span>
            </div>
          </div>
        </section>

        <section className="promedios">
          <div>
            <span className="tile-label">Mi promedio</span>
            <span className="promedio-num">
              <IconoEstrella className="estrella" />
              {s.promedio.mio != null ? decimal(s.promedio.mio) : "—"}
              <small>/10</small>
            </span>
          </div>
          <div className="promedios-sep" />
          <div>
            <span className="tile-label">Promedio TMDB</span>
            <span className="promedio-num">
              <IconoEstrella className="estrella" />
              {s.promedio.tmdb != null ? decimal(s.promedio.tmdb) : "—"}
              <small>/10</small>
            </span>
          </div>
        </section>
        {s.promedio.cantidad > 0 ? (
          <p className="promedios-texto">
            {diff == null || Math.abs(diff) < 0.3
              ? "Coincidís bastante con TMDB"
              : diff > 0
                ? `Tus notas son ${decimal(diff)} puntos más altas que las de TMDB`
                : `Tus notas son ${decimal(Math.abs(diff))} puntos más bajas que las de TMDB`}{" "}
            · {s.promedio.cantidad} {s.promedio.cantidad === 1 ? "título" : "títulos"} con nota
          </p>
        ) : (
          <p className="promedios-texto">Cuando le pongas nota a algo, acá vas a ver cómo te comparás con TMDB.</p>
        )}

        <section className="tiles tiles-segunda">
          <div className="tile">
            <IconoFuego className="tile-icono" />
            <div>
              <span className="tile-label">Racha</span>
              <span className="tile-valor">
                {s.racha.actual} <small>{s.racha.actual === 1 ? "día" : "días"}</small>
              </span>
              <span className="tile-sub">
                Mejor racha: {s.racha.mejor} {s.racha.mejor === 1 ? "día" : "días"}
              </span>
            </div>
          </div>
          <div className="tile">
            <IconoCalendario className="tile-icono" />
            <div>
              <span className="tile-label">Mes récord</span>
              {s.mesRecord ? (
                <>
                  <span className="tile-valor tile-valor-texto">{nombreMes(s.mesRecord.mes)}</span>
                  <span className="tile-sub">
                    {horas(s.mesRecord.minutos)} h · {s.mesRecord.mes.slice(0, 4)}
                  </span>
                </>
              ) : (
                <span className="tile-sub">Todavía sin datos</span>
              )}
            </div>
          </div>
        </section>

        <section className="stats-bloque">
          <h2 className="seccion-h">Mis géneros favoritos</h2>
          {s.generos.length === 0 ? (
            <p className="nota-chica">Todavía no hay títulos vistos{periodo ? ` en ${periodo}` : " o en curso"}.</p>
          ) : (
            <ul className="generos" aria-label="Géneros por porcentaje de títulos">
              {s.generos.slice(0, 4).map((g) => (
                <li
                  key={g.genero}
                  className="genero-tile"
                  title={`${g.genero}: ${g.cantidad} ${g.cantidad === 1 ? "título" : "títulos"}${g.nota != null ? ` · mi promedio ${decimal(g.nota)}` : ""}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {g.poster && <img src={tamano(g.poster, "w185") ?? ""} alt="" loading="lazy" />}
                  <span className="genero-scrim" />
                  <span className="genero-nombre">{g.genero}</span>
                  <span className="genero-pct">{g.porcentaje}%</span>
                </li>
              ))}
            </ul>
          )}
          {s.generos.length > 4 && (
            <p className="nota-chica">
              También: {s.generos.slice(4).map((g) => `${g.genero} ${g.porcentaje}%`).join(" · ")}
            </p>
          )}
        </section>

        <section className="stats-bloque">
          <h2 className="seccion-h">Actores más vistos</h2>
          {s.actores.length === 0 ? (
            <p className="nota-chica">Cuando veas a alguien en más de un título, va a aparecer acá.</p>
          ) : (
            <ol className="actores">
              {s.actores.map((a, i) => (
                <li key={a.id}>
                  <Link href={`/persona/${a.id}`} className="actor">
                    <span className="actor-pos">{i + 1}</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {a.foto ? <img src={a.foto} alt="" loading="lazy" /> : <span className="actor-vacio">{a.nombre.charAt(0)}</span>}
                    <span className="actor-nombre">{a.nombre}</span>
                    <span className="actor-n">
                      {a.cantidad} {a.cantidad === 1 ? "título" : "títulos"}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="stats-bloque">
          <h2 className="seccion-h">Títulos vistos por año</h2>
          {s.porAnio.length === 0 ? (
            <p className="nota-chica">Cuando marques algo como Vista, va a aparecer acá según el año en que lo terminaste.</p>
          ) : (
            <div className="grafico">
              <div className="grafico-eje" aria-hidden="true">
                {marcas.map((m) => (
                  <span key={m}>{m}</span>
                ))}
              </div>
              <div className="grafico-area">
                <div className="grafico-grilla" aria-hidden="true">
                  {marcas.map((m) => (
                    <span key={m} />
                  ))}
                </div>
                <div className="columnas" role="list" aria-label="Títulos terminados por año">
                  {s.porAnio.map((a) => (
                    <Link
                      key={a.anio}
                      href={periodo === a.anio ? "/stats" : `/stats?periodo=${a.anio}`}
                      replace
                      className={`columna${periodo === a.anio ? " on" : ""}`}
                      role="listitem"
                      aria-label={`${a.anio}: ${a.cantidad} títulos`}
                      title={`${a.anio}: ${a.cantidad} títulos`}
                    >
                      <span className="columna-pista">
                        <span className="columna-barra" style={{ height: `${(a.cantidad / tope) * 100}%` }}>
                          <span className="columna-valor">{a.cantidad}</span>
                        </span>
                      </span>
                      <span className="columna-label">{a.anio}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {s.diferencias.length > 0 && (
          <section className="stats-bloque">
            <h2 className="seccion-h">Donde más difiero de TMDB</h2>
            <ul className="desacuerdos">
              {s.diferencias.map((d) => (
                <li key={`${d.media}:${d.id}`}>
                  <Link href={hrefTitulo(d.media, d.id)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {d.poster && <img src={tamano(d.poster, "w92") ?? ""} alt="" />}
                    <span className="desacuerdo-titulo">{d.titulo}</span>
                    <span className="desacuerdo-notas">
                      <b>{d.nota}</b> vs {decimal(d.tmdb)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
