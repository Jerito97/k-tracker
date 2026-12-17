import Link from "next/link";
import { getStats } from "@/lib/biblioteca";
import { hrefTitulo } from "@/components/PosterCard";
import { decimal } from "@/lib/fechas";

export const dynamic = "force-dynamic";

function horas(minutos: number) {
  const h = minutos / 60;
  return h >= 100 ? Math.round(h).toLocaleString("es-AR") : h.toLocaleString("es-AR", { maximumFractionDigits: 1 });
}

export default async function Estadisticas() {
  const s = await getStats();
  const maxGenero = Math.max(1, ...s.generos.map((g) => g.cantidad));
  const maxAnio = Math.max(1, ...s.porAnio.map((a) => a.cantidad));
  const diff = s.promedio.mio != null && s.promedio.tmdb != null ? s.promedio.mio - s.promedio.tmdb : null;

  return (
    <>
      <header className="pagina-header">
        <h1 className="pagina-titulo">
          Estadísticas <span lang="ko">기록</span>
        </h1>
      </header>

      <main className="stats">
        <section className="tiles">
          <div className="tile tile-hero">
            <span className="tile-label">Títulos vistos</span>
            <span className="tile-valor">{s.vistas.total}</span>
            <span className="tile-sub">
              {s.vistas.series} {s.vistas.series === 1 ? "serie" : "series"} · {s.vistas.pelis}{" "}
              {s.vistas.pelis === 1 ? "película" : "películas"}
            </span>
          </div>
          <div className="tile">
            <span className="tile-label">Horas vistas</span>
            <span className="tile-valor">{horas(s.minutos)}</span>
            <span className="tile-sub">{s.capitulos.toLocaleString("es-AR")} capítulos</span>
          </div>
          <div className="tile">
            <span className="tile-label">En mi lista</span>
            <span className="tile-valor">{s.enLista.viendo + s.enLista.para_ver}</span>
            <span className="tile-sub">
              {s.enLista.viendo} viendo · {s.enLista.para_ver} para ver
            </span>
          </div>
        </section>

        <section className="stats-bloque">
          <h2 className="seccion-h">
            Mi promedio vs. TMDB <span lang="ko">평점</span>
          </h2>
          {s.promedio.cantidad === 0 ? (
            <p className="nota-chica">Cuando le pongas nota a algo, acá vas a ver cómo te comparás con TMDB.</p>
          ) : (
            <>
              <div className="versus">
                <div>
                  <span className="versus-num">{s.promedio.mio != null ? decimal(s.promedio.mio) : "—"}</span>
                  <span className="versus-label">Mi promedio</span>
                </div>
                <span className="versus-vs">vs</span>
                <div>
                  <span className="versus-num tenue">{s.promedio.tmdb != null ? decimal(s.promedio.tmdb) : "—"}</span>
                  <span className="versus-label">TMDB</span>
                </div>
              </div>
              <p className="versus-texto">
                {diff == null || Math.abs(diff) < 0.3
                  ? "Coincidís bastante con TMDB"
                  : diff > 0
                    ? `Tus notas son ${decimal(diff)} puntos más altas que las de TMDB`
                    : `Tus notas son ${decimal(Math.abs(diff))} puntos más bajas que las de TMDB`}{" "}
                <span className="nota-chica">({s.promedio.cantidad} títulos con nota)</span>
              </p>
              {s.diferencias.length > 0 && (
                <ul className="desacuerdos">
                  {s.diferencias.map((d) => (
                    <li key={`${d.media}:${d.id}`}>
                      <Link href={hrefTitulo(d.media, d.id)}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {d.poster && <img src={d.poster} alt="" />}
                        <span className="desacuerdo-titulo">{d.titulo}</span>
                        <span className="desacuerdo-notas">
                          <b>{d.nota}</b> vs {decimal(d.tmdb)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>

        <section className="stats-bloque">
          <h2 className="seccion-h">
            Géneros favoritos <span lang="ko">장르</span>
          </h2>
          {s.generos.length === 0 ? (
            <p className="nota-chica">Todavía no hay títulos vistos o en curso.</p>
          ) : (
            <ul className="barras" aria-label="Títulos por género">
              {s.generos.map((g) => (
                <li
                  key={g.genero}
                  className="barra-fila"
                  title={`${g.genero}: ${g.cantidad} títulos${g.nota != null ? ` · mi promedio ${g.nota}` : ""}`}
                >
                  <span className="barra-label">{g.genero}</span>
                  <span className="barra-pista">
                    <span className="barra" style={{ width: `${(g.cantidad / maxGenero) * 100}%` }} />
                    <span className="barra-valor">{g.cantidad}</span>
                  </span>
                  <span className="barra-extra">{g.nota != null ? `★ ${decimal(g.nota)}` : ""}</span>
                </li>
              ))}
            </ul>
          )}
          {s.generos.length > 0 && <p className="nota-chica">Cantidad de títulos vistos o en curso · ★ mi promedio</p>}
        </section>

        <section className="stats-bloque">
          <h2 className="seccion-h">
            Vistos por año <span lang="ko">연도</span>
          </h2>
          {s.porAnio.length === 0 ? (
            <p className="nota-chica">Cuando marques algo como Vista, va a aparecer acá según el año en que lo terminaste.</p>
          ) : (
            <div className="columnas" role="list" aria-label="Títulos terminados por año">
              {s.porAnio.map((a) => (
                <div key={a.anio} className="columna" role="listitem" title={`${a.anio}: ${a.cantidad} títulos`}>
                  <span className="columna-valor">{a.cantidad}</span>
                  <span className="columna-pista">
                    <span className="columna-barra" style={{ height: `${(a.cantidad / maxAnio) * 100}%` }} />
                  </span>
                  <span className="columna-label">{a.anio}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
