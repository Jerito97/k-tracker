import { PaginaMarca } from "@/components/PaginaMarca";
import Link from "next/link";
import { tamano } from "@/lib/imagenes";
import { getStats, type MarcaRecord } from "@/lib/biblioteca";
import { hrefTitulo } from "@/components/PosterCard";
import { IconoCalendario, IconoClaqueta, IconoEstrella, IconoPlay, IconoReloj, SkylineSeul } from "@/components/Iconos";
import { SelectorPeriodo } from "@/components/SelectorPeriodo";
import { GraficoMeses } from "@/components/GraficoMeses";
import { decimal } from "@/lib/fechas";

export const dynamic = "force-dynamic";

function horas(minutos: number) {
  const h = minutos / 60;
  if (h === 0) return "0";
  return h >= 10 ? Math.round(h).toLocaleString("es-AR") : h.toLocaleString("es-AR", { maximumFractionDigits: 1 });
}

/** Las horas vistas pasadas a días de 24 h: "≈ 2,5 días enteros". */
function diasEnteros(minutos: number) {
  const dias = minutos / 60 / 24;
  if (minutos === 0) return "Todavía nada";
  if (dias < 1) return "Menos de un día entero";
  return `≈ ${dias.toLocaleString("es-AR", { maximumFractionDigits: 1 })} ${dias < 1.05 ? "día entero" : "días enteros"}`;
}

function duracionPeli(minutos: number) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** "6 días", "3 semanas", "7 meses". */
function lapso(dias: number) {
  if (dias === 1) return "1 día";
  if (dias < 21) return `${dias} días`;
  if (dias < 60) return `${Math.round(dias / 7)} semanas`;
  const meses = Math.round(dias / 30);
  return meses < 24 ? `${meses} meses` : `${(dias / 365).toLocaleString("es-AR", { maximumFractionDigits: 1 })} años`;
}

function FilaRecord({ etiqueta, r, detalle }: { etiqueta: string; r: MarcaRecord; detalle: string }) {
  return (
    <li>
      <Link href={hrefTitulo(r.media, r.id)} className="record">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {r.poster ? <img src={tamano(r.poster, "w92") ?? ""} alt="" loading="lazy" /> : <span className="record-sin" />}
        <span className="record-texto">
          <span className="tile-label">{etiqueta}</span>
          <span className="record-titulo">{r.titulo}</span>
          <span className="record-detalle">{detalle}</span>
        </span>
      </Link>
    </li>
  );
}

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

function nombreMes(yyyymm: string) {
  return MESES[Number(yyyymm.slice(5, 7)) - 1] ?? yyyymm;
}

export default async function Estadisticas({ searchParams }: { searchParams: { periodo?: string } }) {
  const pedido = Number(searchParams.periodo);
  const periodo = Number.isInteger(pedido) && pedido > 1900 ? pedido : null;
  const s = await getStats(periodo ?? undefined);
  const diff = s.promedio.mio != null && s.promedio.tmdb != null ? s.promedio.mio - s.promedio.tmdb : null;
  const anios = periodo && !s.anios.includes(periodo) ? [periodo, ...s.anios] : s.anios;

  return (
    <>
      <header className="pagina-header con-skyline">
        <SkylineSeul className="skyline" />
        <PaginaMarca />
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
              <span className="tile-sub">{diasEnteros(s.minutos)}</span>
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
            <IconoPlay className="tile-icono" />
            <div>
              <span className="tile-label">Capítulos</span>
              <span className="tile-valor">{s.capitulos.toLocaleString("es-AR")}</span>
              <span className="tile-sub">
                {s.seriesConCapitulos > 0
                  ? `de ${s.seriesConCapitulos} ${s.seriesConCapitulos === 1 ? "serie" : "series"}`
                  : "Todavía ninguno"}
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
          <h2 className="seccion-h">Récords</h2>
          {Object.values(s.records).every((r) => r == null) ? (
            <p className="nota-chica">
              {periodo
                ? `No terminaste nada en ${periodo} todavía.`
                : "Cuando termines series o películas, vas a ver tus récords acá."}
            </p>
          ) : (
            <ul className="records">
              {s.records.rapida && (
                <FilaRecord
                  etiqueta="La que terminaste más rápido"
                  r={s.records.rapida}
                  detalle={`${s.records.rapida.capitulos} capítulos en ${lapso(s.records.rapida.dias)}`}
                />
              )}
              {s.records.larga && (
                <FilaRecord
                  etiqueta="La más larga"
                  r={s.records.larga}
                  detalle={`${s.records.larga.capitulos} capítulos · ${horas(s.records.larga.minutos)} h`}
                />
              )}
              {s.records.lenta && (
                <FilaRecord
                  etiqueta="La que más te duró"
                  r={s.records.lenta}
                  detalle={`${lapso(s.records.lenta.dias)} de principio a fin`}
                />
              )}
              {s.records.peli && (
                <FilaRecord etiqueta="La película más larga" r={s.records.peli} detalle={duracionPeli(s.records.peli.minutos)} />
              )}
            </ul>
          )}
          {!s.records.rapida && s.records.larga && (
            <p className="nota-chica">
              La más rápida aparece cuando termines una serie marcando capítulos en al menos 3 días distintos.
            </p>
          )}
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
          <h2 className="seccion-h">Mes a mes</h2>
          {s.porMes.every((m) => m.minutos === 0 && m.titulos === 0) ? (
            <p className="nota-chica">
              {periodo
                ? `No hay nada marcado en ${periodo}.`
                : "Cuando marques capítulos o termines algo, vas a ver acá cuánto miraste cada mes."}
            </p>
          ) : (
            <GraficoMeses key={periodo ?? "todo"} meses={s.porMes} ultimos12={!periodo} />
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
