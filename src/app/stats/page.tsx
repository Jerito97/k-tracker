import { pedirUsuario } from "@/lib/usuario";
import Link from "next/link";
import { tamano } from "@/lib/imagenes";
import { getStats, type MarcaRecord } from "@/lib/biblioteca";
import { hrefTitulo } from "@/components/PosterCard";
import { IconoPersona, SkylineSeul } from "@/components/Iconos";
import { SelectorPeriodo } from "@/components/SelectorPeriodo";
import { GraficoMeses } from "@/components/GraficoMeses";
import { decimal } from "@/lib/fechas";

export const dynamic = "force-dynamic";

function horas(minutos: number) {
  const h = minutos / 60;
  if (h === 0) return "0";
  return h >= 10 ? Math.round(h).toLocaleString("es-AR") : h.toLocaleString("es-AR", { maximumFractionDigits: 1 });
}

/** Las horas vistas pasadas a días de 24 h: "unos 17 días enteros". */
function diasEnteros(minutos: number) {
  const dias = minutos / 60 / 24;
  if (minutos === 0) return "por ahora: todavía no marcaste nada";
  if (dias < 1) return "de k-dramas y películas";
  const n = dias < 10 ? dias.toLocaleString("es-AR", { maximumFractionDigits: 1 }) : String(Math.round(dias));
  return `de k-dramas y películas, unos ${n} días enteros`;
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

function Record({ etiqueta, r, detalle }: { etiqueta: string; r: MarcaRecord; detalle: string }) {
  return (
    <li>
      <Link href={hrefTitulo(r.media, r.id)} className="record">
        <span className="record-poster">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {r.poster && <img src={tamano(r.poster, "w342") ?? ""} alt="" loading="lazy" />}
        </span>
        <strong>{etiqueta}</strong>
        <span className="record-titulo">{r.titulo}</span>
        <span>{detalle}</span>
      </Link>
    </li>
  );
}

export default async function Estadisticas({ searchParams }: { searchParams: { periodo?: string } }) {
  await pedirUsuario("/stats");
  const pedido = Number(searchParams.periodo);
  const periodo = Number.isInteger(pedido) && pedido > 1900 ? pedido : null;
  const s = await getStats(periodo ?? undefined);
  const diff = s.promedio.mio != null && s.promedio.tmdb != null ? s.promedio.mio - s.promedio.tmdb : null;
  const anios = periodo && !s.anios.includes(periodo) ? [periodo, ...s.anios] : s.anios;

  return (
    <>
      <header className="stats-header">
        <h1 className="stats-h">Estadísticas</h1>
        <SelectorPeriodo anios={anios} actual={periodo} />
        <Link href="/cuenta" className="boton-icono" aria-label="Mi cuenta">
          <IconoPersona />
        </Link>
      </header>

      <main className="stats">
        <section className="stats-horas">
          <SkylineSeul className="skyline" />
          <p className="stats-numero">{horas(s.minutos)}</p>
          <p className="stats-frase">
            {s.minutos === 60 ? "hora" : "horas"} {diasEnteros(s.minutos)}
          </p>
        </section>

        {s.porMes.some((m) => m.minutos > 0 || m.titulos > 0) ? (
          <GraficoMeses key={periodo ?? "todo"} meses={s.porMes} ultimos12={!periodo} />
        ) : (
          <p className="nota-chica">
            {periodo
              ? `No hay nada marcado en ${periodo}.`
              : "Cuando marques capítulos o termines algo, vas a ver acá cuánto miraste cada mes."}
          </p>
        )}

        <dl className="cifras">
          <div>
            <dd>{s.vistas.total}</dd>
            <dt>
              {s.vistas.series} {s.vistas.series === 1 ? "serie" : "series"} y {s.vistas.pelis}{" "}
              {s.vistas.pelis === 1 ? "peli" : "pelis"}
            </dt>
          </div>
          <div>
            <dd>{s.capitulos.toLocaleString("es-AR")}</dd>
            <dt>{s.capitulos === 1 ? "capítulo" : "capítulos"}</dt>
          </div>
          <div>
            <dd>{s.promedio.mio != null ? decimal(s.promedio.mio) : "—"}</dd>
            <dt>mi promedio</dt>
          </div>
        </dl>
        <p className="nota-chica">
          {s.promedio.cantidad === 0
            ? "Cuando le pongas nota a algo, acá vas a ver cómo te comparás con TMDB."
            : diff == null || Math.abs(diff) < 0.3
              ? `Coincidís bastante con TMDB, que les pone ${s.promedio.tmdb != null ? decimal(s.promedio.tmdb) : "—"}.`
              : `Ponés ${decimal(Math.abs(diff))} ${diff > 0 ? "más" : "menos"} que TMDB, que les da ${decimal(s.promedio.tmdb!)} a esos mismos títulos.`}
        </p>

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
                <Record
                  etiqueta="La más rápida"
                  r={s.records.rapida}
                  detalle={`${s.records.rapida.capitulos} capítulos en ${lapso(s.records.rapida.dias)}`}
                />
              )}
              {s.records.larga && (
                <Record
                  etiqueta="La más larga"
                  r={s.records.larga}
                  detalle={`${s.records.larga.capitulos} capítulos · ${horas(s.records.larga.minutos)} h`}
                />
              )}
              {s.records.lenta && (
                <Record
                  etiqueta="La que más te duró"
                  r={s.records.lenta}
                  detalle={`${lapso(s.records.lenta.dias)} de principio a fin`}
                />
              )}
              {s.records.peli && (
                <Record etiqueta="La peli más larga" r={s.records.peli} detalle={duracionPeli(s.records.peli.minutos)} />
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
          <h2 className="seccion-h">Géneros</h2>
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
