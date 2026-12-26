import "server-only";
import { completarReparto } from "./biblioteca";
import { hoy } from "./fechas";
import { mio } from "./mio";
import type { Media } from "./types";

/* Lo que muestra mi perfil: mis gustos (de siempre) y mi tiempo (de siempre o de un año). */

const TZ = "America/Argentina/Buenos_Aires";

export interface TituloPerfil {
  media: Media;
  id: number;
  titulo: string;
  poster: string | null;
}

export type ConNota = TituloPerfil & { nota: number };

/* ------------------------------------------------------------------ gustos */

/** Las mejor puntuadas; a igual nota, la que viene primero en la lista (la más reciente). */
export function mejoresNotas<T extends TituloPerfil & { nota: number | null }>(titulos: T[], cuantas = 5): (T & { nota: number })[] {
  return titulos
    .filter((t): t is T & { nota: number } => t.nota != null)
    .sort((a, b) => b.nota - a.nota)
    .slice(0, cuantas);
}

/** Pósters para el mosaico de arriba: 8, o 4 si no alcanza. Primero los que no están en las mejores notas. */
export function mosaico(titulos: TituloPerfil[], mejores: TituloPerfil[]): string[] {
  const arriba = new Set(mejores.map((t) => t.poster));
  const posters = [...new Set(titulos.map((t) => t.poster).filter((x): x is string => !!x))];
  const orden = [...posters.filter((x) => !arriba.has(x)), ...posters.filter((x) => arriba.has(x))];
  return orden.length >= 8 ? orden.slice(0, 8) : orden.length >= 4 ? orden.slice(0, 4) : [];
}

export interface Genero {
  genero: string;
  cantidad: number;
  nota: number | null;
}

export interface Gustos {
  nombre: string;
  posters: string[];
  mejores: ConNota[];
  generos: Genero[];
  /** El que más veo y el que mejor puntúo, sin contar "Drama": casi todo lleva ese género. */
  masVisto: string | null;
  mejorPuntuado: string | null;
  soloDrama: boolean;
  /** Cuántos títulos tienen cada nota, del 1 al 10. */
  notas: number[];
  promedio: { mio: number; tmdb: number } | null;
  /** Lo que me gustó más y menos que a la mayoría (al menos un punto de diferencia). */
  masQueElResto: (ConNota & { tmdb: number }) | null;
  menosQueElResto: (ConNota & { tmdb: number }) | null;
  actores: { id: number; nombre: string; foto: string | null; cantidad: number }[];
}

const media = (ns: number[]) => ns.reduce((a, b) => a + b, 0) / ns.length;
/** Con menos títulos puntuados que esto, el promedio de un género no dice nada. */
const MINIMO_POR_GENERO = 3;

export async function getGustos(): Promise<Gustos> {
  const { sql, mis, yo } = await mio();
  // No lo espero: si faltan repartos se completan en segundo plano y aparecen la próxima vez.
  void completarReparto().catch(() => {});

  const [[u], filas] = await Promise.all([
    sql<{ nombre: string }[]>`select nombre from usuarios where id = ${yo}`,
    sql<
      {
        media: Media; tmdb_id: number; titulo: string; poster: string | null; nota: number | null; tmdb: number | null;
        generos: string[]; reparto: { id: number; nombre: string; foto: string | null }[] | null; mirada: boolean;
      }[]
    >`
      select media, tmdb_id, titulo, poster, nota, puntaje_tmdb as tmdb, generos, reparto,
        estado in ('vista', 'viendo') as mirada
      from ${mis.titulos()}
      where estado in ('vista', 'viendo') or nota is not null
      order by coalesce(terminado_en, actualizado_en) desc`,
  ]);
  const titulos = filas.map((f) => ({ ...f, id: f.tmdb_id }));
  const miradas = titulos.filter((t) => t.mirada);
  const resumen = ({ media, id, titulo, poster }: TituloPerfil): TituloPerfil => ({ media, id, titulo, poster });
  const mejores = mejoresNotas(titulos).map((t) => ({ ...resumen(t), nota: t.nota }));

  const porGenero = new Map<string, { cantidad: number; notas: number[] }>();
  for (const t of miradas)
    for (const g of t.generos) {
      const x = porGenero.get(g) ?? { cantidad: 0, notas: [] };
      x.cantidad++;
      if (t.nota != null) x.notas.push(t.nota);
      porGenero.set(g, x);
    }
  const generos = [...porGenero]
    .map(([genero, x]) => ({ genero, cantidad: x.cantidad, nota: x.notas.length ? media(x.notas) : null, puntuados: x.notas.length }))
    .sort((a, b) => b.cantidad - a.cantidad || (b.nota ?? 0) - (a.nota ?? 0));
  const otros = generos.filter((g) => g.genero !== "Drama");
  const mejorPuntuado = otros
    .filter((g) => g.puntuados >= MINIMO_POR_GENERO)
    .sort((a, b) => b.nota! - a.nota! || b.cantidad - a.cantidad)[0];

  const notas = Array.from({ length: 10 }, (_, i) => titulos.filter((t) => t.nota === i + 1).length);
  const comparables = titulos
    .filter((t) => t.nota != null && t.tmdb != null && t.tmdb > 0)
    .map((t) => ({ ...resumen(t), nota: t.nota!, tmdb: t.tmdb! }))
    .sort((a, b) => b.nota - b.tmdb - (a.nota - a.tmdb));
  const primera = comparables[0];
  const ultima = comparables[comparables.length - 1];

  const porActor = new Map<number, Gustos["actores"][number]>();
  for (const t of miradas)
    for (const a of t.reparto ?? []) {
      const x = porActor.get(a.id);
      if (x) x.cantidad++;
      else porActor.set(a.id, { ...a, cantidad: 1 });
    }
  const repetidos = [...porActor.values()]
    .filter((a) => a.cantidad > 1)
    .sort((a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre));

  return {
    nombre: u.nombre,
    posters: mosaico(miradas, mejores),
    mejores,
    generos: generos.slice(0, 6).map(({ genero, cantidad, nota }) => ({ genero, cantidad, nota })),
    masVisto: otros[0]?.genero ?? null,
    mejorPuntuado: mejorPuntuado?.genero ?? null,
    soloDrama: generos[0]?.genero === "Drama",
    notas,
    promedio: comparables.length
      ? { mio: media(comparables.map((t) => t.nota)), tmdb: media(comparables.map((t) => t.tmdb)) }
      : null,
    masQueElResto: primera && primera.nota - primera.tmdb >= 1 ? primera : null,
    menosQueElResto: ultima && ultima.tmdb - ultima.nota >= 1 ? ultima : null,
    // Filas completas de a 3.
    actores: repetidos.slice(0, repetidos.length >= 6 ? 6 : 3),
  };
}

/* ------------------------------------------------------------------ tiempo */

export interface MarcaRecord {
  media: Media;
  id: number;
  titulo: string;
  poster: string | null;
  /** Capítulos, minutos o días, según el récord. */
  capitulos: number;
  minutos: number;
  dias: number;
}

export interface Records {
  /** La serie que terminé en menos días. */
  rapida: MarcaRecord | null;
  /** La que más me duró de principio a fin. */
  lenta: MarcaRecord | null;
  /** La serie con más capítulos vistos. */
  larga: MarcaRecord | null;
  /** La película más larga. */
  peli: MarcaRecord | null;
}

/**
 * Para los récords de tiempo solo cuentan las series con capítulos marcados en
 * al menos 3 días distintos: las que cargué de una vez (ya vistas antes) no
 * dicen nada sobre cuánto tardé.
 */
const DIAS_MINIMOS_RECORD = 3;

export interface MesPerfil {
  mes: string; // YYYY-MM
  minutos: number;
  terminados: TituloPerfil[];
}

export interface Tiempo {
  /** De siempre, aunque se pida un año. */
  minutos: number;
  titulos: number;
  /** Los 12 meses del año pedido, o los últimos 12. */
  porMes: MesPerfil[];
  /** Años con actividad, para el selector. */
  anios: number[];
  records: Records;
}

/** Los 12 meses (YYYY-MM) del gráfico: los del año pedido, o los últimos 12 hasta este mes. */
function rangoMeses(anio?: number): string[] {
  const dosDigitos = (n: number) => String(n).padStart(2, "0");
  if (anio) return Array.from({ length: 12 }, (_, i) => `${anio}-${dosDigitos(i + 1)}`);
  const [a, m] = hoy().split("-").map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const total = a * 12 + (m - 1) - (11 - i);
    return `${Math.floor(total / 12)}-${dosDigitos((total % 12) + 1)}`;
  });
}

export async function getTiempo(anio?: number): Promise<Tiempo> {
  const { sql, mis } = await mio();
  const enAnio = anio ? sql`and extract(year from t.terminado_en at time zone ${TZ}) = ${anio}` : sql``;
  const meses = rangoMeses(anio);
  const desde = meses[0];
  const hasta = meses[meses.length - 1];
  // Cada rato mirado: un capítulo marcado o una película terminada.
  const ratos = sql`(
    select 'tv' as media, e.tv_id as id, e.visto_en as cuando, coalesce(e.duracion, t.duracion, 60) as m
    from ${mis.episodios_vistos("e")} left join ${mis.titulos("t")} on t.media = 'tv' and t.tmdb_id = e.tv_id
    union all
    select 'movie', tmdb_id, terminado_en, coalesce(duracion, 0)
    from ${mis.titulos()} where media = 'movie' and estado = 'vista'
  ) as r`;

  const [[total], minutosMes, terminados, anios, seriesRecord, peliRecord] = await Promise.all([
    sql<{ minutos: number; titulos: number }[]>`
      select coalesce(sum(m), 0)::int as minutos, count(distinct (media, id))::int as titulos from ${ratos}`,
    sql<{ mes: string; minutos: number }[]>`
      select to_char(cuando at time zone ${TZ}, 'YYYY-MM') as mes, sum(m)::int as minutos from ${ratos}
      where to_char(cuando at time zone ${TZ}, 'YYYY-MM') between ${desde} and ${hasta} group by 1`,
    sql<{ mes: string; media: Media; tmdb_id: number; titulo: string; poster: string | null }[]>`
      select to_char(terminado_en at time zone ${TZ}, 'YYYY-MM') as mes, media, tmdb_id, titulo, poster
      from ${mis.titulos()} where estado = 'vista'
        and to_char(terminado_en at time zone ${TZ}, 'YYYY-MM') between ${desde} and ${hasta}
      order by terminado_en desc`,
    sql<{ anio: number }[]>`
      select distinct extract(year from f at time zone ${TZ})::int as anio from (
        select terminado_en as f from ${mis.titulos()} where terminado_en is not null
        union all select visto_en from ${mis.episodios_vistos()}
      ) x order by anio desc`,
    sql<{ tmdb_id: number; titulo: string; poster: string | null; caps: number; minutos: number; dias_distintos: number; dias: number }[]>`
      select t.tmdb_id, t.titulo, t.poster,
        count(*)::int as caps,
        coalesce(sum(coalesce(e.duracion, t.duracion, 60)), 0)::int as minutos,
        count(distinct (e.visto_en at time zone ${TZ})::date)::int as dias_distintos,
        ((max(e.visto_en at time zone ${TZ}))::date - (min(e.visto_en at time zone ${TZ}))::date + 1)::int as dias
      from ${mis.titulos("t")} join ${mis.episodios_vistos("e")} on e.tv_id = t.tmdb_id
      where t.media = 'tv' and t.estado = 'vista' ${enAnio}
      group by t.tmdb_id, t.titulo, t.poster`,
    sql<{ tmdb_id: number; titulo: string; poster: string | null; duracion: number }[]>`
      select tmdb_id, titulo, poster, duracion from ${mis.titulos("t")}
      where media = 'movie' and estado = 'vista' and duracion is not null ${enAnio}
      order by duracion desc limit 1`,
  ]);

  const min = new Map(minutosMes.map((m) => [m.mes, m.minutos]));
  return {
    minutos: total.minutos,
    titulos: total.titulos,
    porMes: meses.map((mes) => ({
      mes,
      minutos: min.get(mes) ?? 0,
      terminados: terminados
        .filter((t) => t.mes === mes)
        .map((t) => ({ media: t.media, id: t.tmdb_id, titulo: t.titulo, poster: t.poster })),
    })),
    anios: anios.map((a) => a.anio),
    records: armarRecords(seriesRecord, peliRecord[0] ?? null),
  };
}

function armarRecords(
  series: { tmdb_id: number; titulo: string; poster: string | null; caps: number; minutos: number; dias_distintos: number; dias: number }[],
  peli: { tmdb_id: number; titulo: string; poster: string | null; duracion: number } | null,
): Records {
  const aRecord = (s: (typeof series)[number]): MarcaRecord => ({
    media: "tv",
    id: s.tmdb_id,
    titulo: s.titulo,
    poster: s.poster,
    capitulos: s.caps,
    minutos: s.minutos,
    dias: s.dias,
  });
  const conTiempo = series.filter((s) => s.dias_distintos >= DIAS_MINIMOS_RECORD);
  const rapida = [...conTiempo].sort((a, b) => a.dias - b.dias || b.caps - a.caps)[0];
  const lenta = [...conTiempo].sort((a, b) => b.dias - a.dias || b.caps - a.caps)[0];
  const larga = [...series].sort((a, b) => b.caps - a.caps || b.minutos - a.minutos)[0];
  return {
    rapida: rapida ? aRecord(rapida) : null,
    // Si hay una sola serie con fechas, la más rápida y la más lenta serían la misma.
    lenta: lenta && lenta !== rapida ? aRecord(lenta) : null,
    larga: larga ? aRecord(larga) : null,
    peli: peli
      ? { media: "movie", id: peli.tmdb_id, titulo: peli.titulo, poster: peli.poster, capitulos: 0, minutos: peli.duracion, dias: 0 }
      : null,
  };
}
