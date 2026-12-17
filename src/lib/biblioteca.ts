import "server-only";
import { db } from "./db";
import { getDetalle } from "./tmdb";
import type { Estado, Media } from "./types";

/** Mis datos: lo que agregué a la lista, mis notas, reseñas y capítulos vistos. */

export interface Entrada {
  media: Media;
  id: number;
  estado: Estado;
  nota: number | null;
  resena: string | null;
  titulo: string;
  tituloOriginal: string | null;
  poster: string | null;
  fecha: string | null;
  generos: string[];
  duracion: number | null;
  totalEpisodios: number | null;
  puntajeTmdb: number | null;
  terminadoEn: string | null;
}

interface Fila {
  media: Media;
  tmdb_id: number;
  estado: Estado;
  nota: number | null;
  resena: string | null;
  titulo: string;
  titulo_original: string | null;
  poster: string | null;
  fecha: string | null;
  generos: string[];
  duracion: number | null;
  total_episodios: number | null;
  puntaje_tmdb: number | null;
  terminado_en: Date | null;
}

function aEntrada(f: Fila): Entrada {
  return {
    media: f.media,
    id: f.tmdb_id,
    estado: f.estado,
    nota: f.nota,
    resena: f.resena,
    titulo: f.titulo,
    tituloOriginal: f.titulo_original,
    poster: f.poster,
    fecha: f.fecha,
    generos: f.generos ?? [],
    duracion: f.duracion,
    totalEpisodios: f.total_episodios,
    puntajeTmdb: f.puntaje_tmdb,
    terminadoEn: f.terminado_en ? f.terminado_en.toISOString() : null,
  };
}

export async function getEntrada(media: Media, id: number): Promise<Entrada | null> {
  const sql = await db();
  const [f] = await sql<Fila[]>`select * from titulos where media = ${media} and tmdb_id = ${id}`;
  return f ? aEntrada(f) : null;
}

/** Mapa "media:id" → estado, para marcar las tarjetas de Explorar. */
export async function getEstados(): Promise<Map<string, Estado>> {
  const sql = await db();
  const filas = await sql<{ media: Media; tmdb_id: number; estado: Estado }[]>`
    select media, tmdb_id, estado from titulos`;
  return new Map(filas.map((f) => [`${f.media}:${f.tmdb_id}`, f.estado]));
}

export interface Cambios {
  estado?: Estado;
  nota?: number | null;
  resena?: string | null;
}

export async function guardarEntrada(media: Media, id: number, cambios: Cambios): Promise<Entrada> {
  const sql = await db();
  const d = await getDetalle(media, id);
  const actual = await getEntrada(media, id);

  const estado: Estado =
    cambios.estado ?? actual?.estado ?? (cambios.nota != null ? "vista" : "para_ver");
  const nota = cambios.nota !== undefined ? cambios.nota : actual?.nota ?? null;
  const resena = cambios.resena !== undefined ? cambios.resena : actual?.resena ?? null;

  const snapshot = {
    titulo: d.titulo,
    titulo_original: d.tituloOriginal || null,
    poster: d.poster ? d.poster.replace("/w780/", "/w500/") : null,
    fecha: d.estreno,
    generos: d.generos,
    duracion: d.duracion,
    total_episodios: d.totalEpisodios,
    puntaje_tmdb: d.puntaje,
  };

  const [f] = await sql<Fila[]>`
    insert into titulos (
      media, tmdb_id, estado, nota, resena,
      titulo, titulo_original, poster, fecha, generos, duracion, total_episodios, puntaje_tmdb,
      terminado_en
    ) values (
      ${media}, ${id}, ${estado}, ${nota}, ${resena},
      ${snapshot.titulo}, ${snapshot.titulo_original}, ${snapshot.poster}, ${snapshot.fecha},
      ${sql.array(snapshot.generos)}, ${snapshot.duracion}, ${snapshot.total_episodios}, ${snapshot.puntaje_tmdb},
      ${estado === "vista" ? sql`now()` : null}
    )
    on conflict (media, tmdb_id) do update set
      estado = excluded.estado,
      nota = excluded.nota,
      resena = excluded.resena,
      titulo = excluded.titulo,
      titulo_original = excluded.titulo_original,
      poster = excluded.poster,
      fecha = excluded.fecha,
      generos = excluded.generos,
      duracion = excluded.duracion,
      total_episodios = excluded.total_episodios,
      puntaje_tmdb = excluded.puntaje_tmdb,
      actualizado_en = now(),
      terminado_en = case
        when excluded.estado = 'vista' then coalesce(titulos.terminado_en, now())
        else null
      end
    returning *`;
  return aEntrada(f);
}

export async function quitarEntrada(media: Media, id: number): Promise<void> {
  const sql = await db();
  await sql.begin(async (tx) => {
    await tx`delete from titulos where media = ${media} and tmdb_id = ${id}`;
    if (media === "tv") await tx`delete from episodios_vistos where tv_id = ${id}`;
  });
}

export async function listar(estado: Estado): Promise<Entrada[]> {
  const sql = await db();
  const filas = await sql<Fila[]>`
    select * from titulos where estado = ${estado}
    order by coalesce(terminado_en, actualizado_en) desc`;
  return filas.map(aEntrada);
}

export async function contarPorEstado(): Promise<Record<Estado, number>> {
  const sql = await db();
  const filas = await sql<{ estado: Estado; n: number }[]>`
    select estado, count(*)::int as n from titulos group by estado`;
  const out: Record<Estado, number> = { para_ver: 0, viendo: 0, vista: 0, abandonada: 0 };
  for (const f of filas) out[f.estado] = f.n;
  return out;
}

/* --------------------------------------------------------------- capítulos */

export async function getEpisodiosVistos(tvId: number): Promise<string[]> {
  const sql = await db();
  const filas = await sql<{ temporada: number; episodio: number }[]>`
    select temporada, episodio from episodios_vistos where tv_id = ${tvId}`;
  return filas.map((f) => `${f.temporada}-${f.episodio}`);
}

/** Capítulos vistos por serie, para varias series a la vez. */
export async function contarEpisodiosVistos(tvIds: number[]): Promise<Map<number, number>> {
  if (tvIds.length === 0) return new Map();
  const sql = await db();
  const filas = await sql<{ tv_id: number; n: number }[]>`
    select tv_id, count(*)::int as n from episodios_vistos
    where tv_id = any(${sql.array(tvIds)}::int[]) group by tv_id`;
  return new Map(filas.map((f) => [f.tv_id, f.n]));
}

export interface EpisodioMarca {
  temporada: number;
  episodio: number;
  duracion: number | null;
}

export async function marcarEpisodios(tvId: number, episodios: EpisodioMarca[], visto: boolean) {
  if (episodios.length === 0) return;
  const sql = await db();

  if (visto) {
    // Si la serie no estaba en mi lista (o estaba "Para ver"), pasa a "Viendo".
    const actual = await getEntrada("tv", tvId);
    if (!actual || actual.estado === "para_ver") await guardarEntrada("tv", tvId, { estado: "viendo" });

    const filas = episodios.map((e) => ({
      tv_id: tvId,
      temporada: e.temporada,
      episodio: e.episodio,
      duracion: e.duracion,
    }));
    await sql`
      insert into episodios_vistos ${sql(filas, "tv_id", "temporada", "episodio", "duracion")}
      on conflict (tv_id, temporada, episodio) do update set duracion = excluded.duracion`;
  } else {
    for (const e of episodios) {
      await sql`delete from episodios_vistos
        where tv_id = ${tvId} and temporada = ${e.temporada} and episodio = ${e.episodio}`;
    }
  }
}

/* ----------------------------------------------------------- estadísticas */

export interface Stats {
  vistas: { total: number; series: number; pelis: number };
  enLista: Record<Estado, number>;
  capitulos: number;
  minutos: number;
  generos: { genero: string; cantidad: number; nota: number | null }[];
  promedio: { mio: number | null; tmdb: number | null; cantidad: number };
  diferencias: { media: Media; id: number; titulo: string; poster: string | null; nota: number; tmdb: number }[];
  porAnio: { anio: number; cantidad: number }[];
}

export async function getStats(): Promise<Stats> {
  const sql = await db();
  const [vistas, minutosPelis, episodios, generos, promedio, diferencias, porAnio, enLista] = await Promise.all([
    sql<{ media: Media; n: number }[]>`
      select media, count(*)::int as n from titulos where estado = 'vista' group by media`,
    sql<{ m: number }[]>`
      select coalesce(sum(duracion), 0)::int as m from titulos where media = 'movie' and estado = 'vista'`,
    sql<{ n: number; m: number }[]>`
      select count(*)::int as n, coalesce(sum(coalesce(e.duracion, t.duracion, 60)), 0)::int as m
      from episodios_vistos e
      left join titulos t on t.media = 'tv' and t.tmdb_id = e.tv_id`,
    sql<{ genero: string; cantidad: number; nota: number | null }[]>`
      select g as genero, count(*)::int as cantidad, round(avg(nota)::numeric, 1)::float as nota
      from titulos, unnest(generos) as g
      where estado in ('vista', 'viendo')
      group by g order by cantidad desc, nota desc nulls last limit 8`,
    sql<{ mio: number | null; tmdb: number | null; n: number }[]>`
      select round(avg(nota)::numeric, 1)::float as mio,
             round(avg(puntaje_tmdb)::numeric, 1)::float as tmdb,
             count(*)::int as n
      from titulos where nota is not null and puntaje_tmdb is not null`,
    sql<{ media: Media; tmdb_id: number; titulo: string; poster: string | null; nota: number; puntaje_tmdb: number }[]>`
      select media, tmdb_id, titulo, poster, nota, puntaje_tmdb from titulos
      where nota is not null and puntaje_tmdb is not null
      order by abs(nota - puntaje_tmdb) desc limit 3`,
    sql<{ anio: number; cantidad: number }[]>`
      select extract(year from terminado_en at time zone 'America/Argentina/Buenos_Aires')::int as anio,
             count(*)::int as cantidad
      from titulos where estado = 'vista' and terminado_en is not null
      group by anio order by anio`,
    contarPorEstado(),
  ]);

  const series = vistas.find((v) => v.media === "tv")?.n ?? 0;
  const pelis = vistas.find((v) => v.media === "movie")?.n ?? 0;

  return {
    vistas: { total: series + pelis, series, pelis },
    enLista,
    capitulos: episodios[0]?.n ?? 0,
    minutos: (minutosPelis[0]?.m ?? 0) + (episodios[0]?.m ?? 0),
    generos,
    promedio: { mio: promedio[0]?.mio ?? null, tmdb: promedio[0]?.tmdb ?? null, cantidad: promedio[0]?.n ?? 0 },
    diferencias: diferencias.map((d) => ({
      media: d.media,
      id: d.tmdb_id,
      titulo: d.titulo,
      poster: d.poster,
      nota: d.nota,
      tmdb: d.puntaje_tmdb,
    })),
    porAnio,
  };
}
