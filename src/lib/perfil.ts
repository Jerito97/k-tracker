import "server-only";
import { completarReparto } from "./biblioteca";
import { mio } from "./mio";
import type { Media } from "./types";

/* Lo que muestra mi perfil: el estante con lo que terminé, y mis gustos. */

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
  records: Records;
}

const media = (ns: number[]) => ns.reduce((a, b) => a + b, 0) / ns.length;
/** Con menos títulos puntuados que esto, el promedio de un género no dice nada. */
const MINIMO_POR_GENERO = 3;

export async function getGustos(): Promise<Gustos> {
  const { sql, mis } = await mio();
  // No lo espero: si faltan repartos se completan en segundo plano y aparecen la próxima vez.
  void completarReparto().catch(() => {});

  const [filas, records] = await Promise.all([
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
    getRecords(),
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
    records,
  };
}

/* ---------------------------------------------------------------- récords */

/* Sin récords de velocidad: la fecha de un capítulo es la del día en que lo marqué, no la del día en que lo vi. */
export interface Records {
  /** La serie con más capítulos vistos. */
  larga: (TituloPerfil & { capitulos: number; minutos: number }) | null;
  /** La película más larga. */
  peli: (TituloPerfil & { minutos: number }) | null;
}

async function getRecords(): Promise<Records> {
  const { sql, mis } = await mio();
  const [[larga], [peli]] = await Promise.all([
    sql<(TituloPerfil & { capitulos: number; minutos: number })[]>`
      select t.media, t.tmdb_id as id, t.titulo, t.poster,
        coalesce(nullif(count(e.tv_id), 0), t.total_episodios, 0)::int as capitulos,
        coalesce(sum(coalesce(e.duracion, t.duracion, 60)) filter (where e.tv_id is not null),
          t.total_episodios * coalesce(t.duracion, 60), 0)::int as minutos
      from ${mis.titulos("t")} left join ${mis.episodios_vistos("e")} on e.tv_id = t.tmdb_id
      where t.media = 'tv' and t.estado = 'vista'
      group by t.media, t.tmdb_id, t.titulo, t.poster, t.total_episodios, t.duracion
      order by capitulos desc, minutos desc limit 1`,
    sql<(TituloPerfil & { minutos: number })[]>`
      select media, tmdb_id as id, titulo, poster, duracion as minutos from ${mis.titulos()}
      where media = 'movie' and estado = 'vista' and duracion is not null
      order by duracion desc limit 1`,
  ]);
  return { larga: larga?.capitulos ? larga : null, peli: peli ?? null };
}

/* ---------------------------------------------------------------- estante */

/** Arriba de todo: quién soy y cuánto miré en total. */
export async function getResumen(): Promise<{ nombre: string; minutos: number; titulos: number }> {
  const { sql, mis, yo } = await mio();
  const [r] = await sql<{ nombre: string; minutos: number; titulos: number }[]>`
    select (select nombre from usuarios where id = ${yo}) as nombre,
      coalesce(sum(m), 0)::int as minutos, count(distinct (media, id))::int as titulos
    from (
      select 'tv' as media, e.tv_id as id, coalesce(e.duracion, t.duracion, 60) as m
      from ${mis.episodios_vistos("e")} left join ${mis.titulos("t")} on t.media = 'tv' and t.tmdb_id = e.tv_id
      union all
      select 'movie', tmdb_id, coalesce(duracion, 0) from ${mis.titulos()} where media = 'movie' and estado = 'vista'
      union all
      -- Las que marqué como Vista sin ir capítulo por capítulo: la serie entera.
      select 'tv', t.tmdb_id, coalesce(t.total_episodios, 0) * coalesce(t.duracion, 60) from ${mis.titulos("t")}
      where t.media = 'tv' and t.estado = 'vista'
        and not exists (select 1 from ${mis.episodios_vistos("e")} where e.tv_id = t.tmdb_id)
    ) as r`;
  return r;
}

export type Terminado = TituloPerfil & { nota: number | null; /** YYYY-MM-DD */ dia: string | null };

/** Todo lo que terminé, de lo más reciente a lo más viejo. */
export async function getEstante(): Promise<Terminado[]> {
  const { sql, mis } = await mio();
  const filas = await sql<Terminado[]>`
    select media, tmdb_id as id, titulo, poster, nota, to_char(terminado_en at time zone ${TZ}, 'YYYY-MM-DD') as dia
    from ${mis.titulos()} where estado = 'vista'
    order by terminado_en desc nulls last`;
  return [...filas];
}
