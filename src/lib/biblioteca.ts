import "server-only";
import { mio } from "./mio";
import { getDetalle } from "./tmdb";
import { hoy } from "./fechas";
import type { Estado, Media } from "./types";
import type { FiltrosLista } from "./lista";

const TZ = "America/Argentina/Buenos_Aires";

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
  const { sql, mis } = await mio();
  const [f] = await sql<Fila[]>`select * from ${mis.titulos()} where media = ${media} and tmdb_id = ${id}`;
  return f ? aEntrada(f) : null;
}

/** Mapa "media:id" → estado, para marcar las tarjetas de Explorar. */
export async function getEstados(): Promise<Map<string, Estado>> {
  const { sql, mis } = await mio();
  const filas = await sql<{ media: Media; tmdb_id: number; estado: Estado }[]>`
    select media, tmdb_id, estado from ${mis.titulos()}`;
  return new Map(filas.map((f) => [`${f.media}:${f.tmdb_id}`, f.estado]));
}

export interface Cambios {
  estado?: Estado;
  nota?: number | null;
  resena?: string | null;
}

export async function guardarEntrada(media: Media, id: number, cambios: Cambios): Promise<Entrada> {
  const { sql, yo } = await mio();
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
    reparto: repartoCorto(d.reparto),
  };

  const [f] = await sql<Fila[]>`
    insert into titulos (
      usuario_id, media, tmdb_id, estado, nota, resena,
      titulo, titulo_original, poster, fecha, generos, duracion, total_episodios, puntaje_tmdb, reparto,
      terminado_en
    ) values (
      ${yo}, ${media}, ${id}, ${estado}, ${nota}, ${resena},
      ${snapshot.titulo}, ${snapshot.titulo_original}, ${snapshot.poster}, ${snapshot.fecha},
      ${sql.array(snapshot.generos)}, ${snapshot.duracion}, ${snapshot.total_episodios}, ${snapshot.puntaje_tmdb},
      ${sql.json(snapshot.reparto)},
      ${estado === "vista" ? sql`now()` : null}
    )
    on conflict (usuario_id, media, tmdb_id) do update set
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
      reparto = excluded.reparto,
      actualizado_en = now(),
      terminado_en = case
        when excluded.estado = 'vista' then coalesce(titulos.terminado_en, now())
        else null
      end
    returning *`;
  return aEntrada(f);
}

/**
 * Cambia el día en que terminé un título (por si lo marqué como Vista tarde).
 * En series, los capítulos que marqué ese mismo día (la carga de golpe) pasan
 * a la fecha nueva; los que fui marcando otros días quedan como estaban.
 */
export async function cambiarFechaTerminado(media: Media, id: number, fecha: string): Promise<Entrada> {
  const { sql, mis, yo } = await mio();
  const nueva = sql`((${fecha}::date + time '12:00') at time zone ${TZ})`;
  const fila = await sql.begin(async (tx) => {
    const [antes] = await tx<{ dia: string | null }[]>`
      select to_char(terminado_en at time zone ${TZ}, 'YYYY-MM-DD') as dia from ${mis.titulos()}
      where usuario_id = ${yo} and media = ${media} and tmdb_id = ${id} and estado = 'vista' for update`;
    if (!antes) throw new Error("Solo se puede cambiar la fecha de algo marcado como Vista.");
    if (media === "tv" && antes.dia) {
      await tx`
        update episodios_vistos set visto_en = ${nueva}
        where usuario_id = ${yo} and tv_id = ${id} and to_char(visto_en at time zone ${TZ}, 'YYYY-MM-DD') = ${antes.dia}`;
    }
    const [f] = await tx<Fila[]>`
      update titulos set terminado_en = ${nueva}, actualizado_en = now()
      where usuario_id = ${yo} and media = ${media} and tmdb_id = ${id} returning *`;
    return f;
  });
  return aEntrada(fila);
}

/**
 * Para el reparto de una ficha: en qué otros títulos míos (vistos o viendo)
 * aparece cada actor. Devuelve actor → títulos, del más reciente al más viejo.
 */
export async function dondeLosVi(
  actores: number[],
  excluir: { media: Media; id: number }
): Promise<Map<number, { media: Media; id: number; titulo: string }[]>> {
  const out = new Map<number, { media: Media; id: number; titulo: string }[]>();
  if (actores.length === 0) return out;
  const { sql, mis } = await mio();
  const filas = await sql<{ actor: number; media: Media; tmdb_id: number; titulo: string }[]>`
    select (e->>'id')::int as actor, t.media, t.tmdb_id, t.titulo
    from ${mis.titulos("t")}, jsonb_array_elements(t.reparto) e
    where t.reparto is not null
      and t.estado in ('vista', 'viendo')
      and (e->>'id')::int = any(${sql.array(actores)}::int[])
      and not (t.media = ${excluir.media} and t.tmdb_id = ${excluir.id})
    order by coalesce(t.terminado_en, t.actualizado_en) desc`;
  for (const f of filas) {
    const lista = out.get(f.actor) ?? [];
    lista.push({ media: f.media, id: f.tmdb_id, titulo: f.titulo });
    out.set(f.actor, lista);
  }
  return out;
}

type RepartoCorto = { id: number; nombre: string; foto: string | null }[];

function repartoCorto(reparto: { id: number; nombre: string; foto: string | null }[]): RepartoCorto {
  return reparto.slice(0, 10).map(({ id, nombre, foto }) => ({ id, nombre, foto }));
}

/** Completa el reparto de títulos guardados antes de que existiera la columna (de a pocos). */
export async function completarReparto() {
  const { sql, mis, yo } = await mio();
  const faltan = await sql<{ media: Media; tmdb_id: number }[]>`
    select media, tmdb_id from ${mis.titulos()}
    where reparto is null and estado in ('vista', 'viendo') limit 15`;
  await Promise.all(
    faltan.map(async (f) => {
      try {
        const d = await getDetalle(f.media, f.tmdb_id);
        await sql`update titulos set reparto = ${sql.json(repartoCorto(d.reparto))}
          where usuario_id = ${yo} and media = ${f.media} and tmdb_id = ${f.tmdb_id}`;
      } catch {
        /* se reintenta la próxima vez */
      }
    })
  );
}

export async function quitarEntrada(media: Media, id: number): Promise<void> {
  const { sql, yo } = await mio();
  await sql.begin(async (tx) => {
    await tx`delete from titulos where usuario_id = ${yo} and media = ${media} and tmdb_id = ${id}`;
    if (media === "tv") await tx`delete from episodios_vistos where usuario_id = ${yo} and tv_id = ${id}`;
  });
}

/**
 * Títulos de una pestaña, con orden y filtros. Con `q` busca por título (en
 * inglés u original) en toda la lista, sin importar el estado.
 */
export async function listar(
  estado: Estado,
  f: FiltrosLista = { orden: "", tipo: "", genero: "" },
  q = ""
): Promise<{ titulos: Entrada[]; generos: string[] }> {
  const { sql, mis } = await mio();
  const patron = `%${q.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const donde = q.trim()
    ? sql`(titulo ilike ${patron} or titulo_original ilike ${patron})`
    : sql`estado = ${estado}`;
  const orden = {
    "": sql`coalesce(terminado_en, actualizado_en) desc`,
    az: sql`lower(titulo) asc`,
    nota: sql`nota desc nulls last, puntaje_tmdb desc nulls last`,
    tmdb: sql`puntaje_tmdb desc nulls last`,
    estreno: sql`fecha desc nulls last`,
    agregado: sql`agregado_en asc`,
  }[f.orden];
  const [filas, generos] = await Promise.all([
    sql<Fila[]>`
      select * from ${mis.titulos()} where ${donde}
      ${f.tipo ? sql`and media = ${f.tipo}` : sql``}
      ${f.genero ? sql`and ${f.genero} = any(generos)` : sql``}
      order by ${orden}, lower(titulo)`,
    // Géneros presentes en esta pestaña, para el filtro.
    sql<{ g: string }[]>`
      select distinct unnest(generos) as g from ${mis.titulos()} where ${donde}
      ${f.tipo ? sql`and media = ${f.tipo}` : sql``}
      order by g`,
  ]);
  return { titulos: filas.map(aEntrada), generos: generos.map((r) => r.g) };
}

export async function contarPorEstado(): Promise<Record<Estado, number>> {
  const { sql, mis } = await mio();
  const filas = await sql<{ estado: Estado; n: number }[]>`
    select estado, count(*)::int as n from ${mis.titulos()} group by estado`;
  const out: Record<Estado, number> = { para_ver: 0, viendo: 0, vista: 0, abandonada: 0 };
  for (const f of filas) out[f.estado] = f.n;
  return out;
}

/* --------------------------------------------------------------- capítulos */

export async function getEpisodiosVistos(tvId: number): Promise<string[]> {
  const { sql, mis } = await mio();
  const filas = await sql<{ temporada: number; episodio: number }[]>`
    select temporada, episodio from ${mis.episodios_vistos()} where tv_id = ${tvId}`;
  return filas.map((f) => `${f.temporada}-${f.episodio}`);
}

/** Capítulos vistos por serie, para varias series a la vez. */
export async function contarEpisodiosVistos(tvIds: number[]): Promise<Map<number, number>> {
  if (tvIds.length === 0) return new Map();
  const { sql, mis } = await mio();
  const filas = await sql<{ tv_id: number; n: number }[]>`
    select tv_id, count(*)::int as n from ${mis.episodios_vistos()}
    where tv_id = any(${sql.array(tvIds)}::int[]) group by tv_id`;
  return new Map(filas.map((f) => [f.tv_id, f.n]));
}

/** Capítulos vistos de varias series ("temporada-episodio"), para saber cuál sigue. */
export async function episodiosVistosPorSerie(tvIds: number[]): Promise<Map<number, Set<string>>> {
  const out = new Map<number, Set<string>>(tvIds.map((id) => [id, new Set<string>()]));
  if (tvIds.length === 0) return out;
  const { sql, mis } = await mio();
  const filas = await sql<{ tv_id: number; temporada: number; episodio: number }[]>`
    select tv_id, temporada, episodio from ${mis.episodios_vistos()}
    where tv_id = any(${sql.array(tvIds)}::int[])`;
  for (const f of filas) out.get(f.tv_id)?.add(`${f.temporada}-${f.episodio}`);
  return out;
}

export interface EpisodioMarca {
  temporada: number;
  episodio: number;
  duracion: number | null;
}

export async function marcarEpisodios(tvId: number, episodios: EpisodioMarca[], visto: boolean) {
  if (episodios.length === 0) return;
  const { sql, yo } = await mio();

  if (visto) {
    // Si la serie no estaba en mi lista (o estaba "Para ver"), pasa a "Viendo".
    const actual = await getEntrada("tv", tvId);
    if (!actual || actual.estado === "para_ver") await guardarEntrada("tv", tvId, { estado: "viendo" });

    const filas = episodios.map((e) => ({
      usuario_id: yo,
      tv_id: tvId,
      temporada: e.temporada,
      episodio: e.episodio,
      duracion: e.duracion,
    }));
    await sql`
      insert into episodios_vistos ${sql(filas, "usuario_id", "tv_id", "temporada", "episodio", "duracion")}
      on conflict (usuario_id, tv_id, temporada, episodio) do update set duracion = excluded.duracion`;
  } else {
    for (const e of episodios) {
      await sql`delete from episodios_vistos
        where usuario_id = ${yo} and tv_id = ${tvId} and temporada = ${e.temporada} and episodio = ${e.episodio}`;
    }
  }
}

/* ----------------------------------------------------------- estadísticas */

export interface Stats {
  vistas: { total: number; series: number; pelis: number };
  capitulos: number;
  /** Series distintas de las que vi capítulos en el período. */
  seriesConCapitulos: number;
  minutos: number;
  /** Géneros con su porcentaje sobre el total, y el póster de mi título mejor puntuado de ese género. */
  generos: { genero: string; cantidad: number; porcentaje: number; nota: number | null; poster: string | null }[];
  promedio: { mio: number | null; tmdb: number | null; cantidad: number };
  diferencias: { media: Media; id: number; titulo: string; poster: string | null; nota: number; tmdb: number }[];
  /** Mes a mes: los 12 del año elegido, o los últimos 12 si es "todo el tiempo". */
  porMes: { mes: string; minutos: number; titulos: number }[];
  /** Años con actividad, para el selector de período. */
  anios: number[];
  /** El mes con más horas vistas. */
  mesRecord: { mes: string; minutos: number } | null;
  actores: { id: number; nombre: string; foto: string | null; cantidad: number }[];
  records: Records;
}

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


/**
 * Estadísticas de todo el tiempo o de un año.
 * Con año: cuenta lo que terminé ese año y los capítulos que vi ese año.
 * Sin año: lo terminado, y para géneros también lo que estoy viendo.
 */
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

export async function getStats(anio?: number): Promise<Stats> {
  const { sql, mis } = await mio();
  type Fragmento = any; // fragmento SQL de postgres.js (los tipos genéricos no lo aceptan bien)
  const enAnio = (col: Fragmento) =>
    anio ? sql`and extract(year from ${col} at time zone ${TZ}) = ${anio}` : sql``;
  const terminado = () => sql`terminado_en`;
  const fechaNota = () => sql`coalesce(terminado_en, actualizado_en)`;
  const generoEstados = anio ? sql`estado = 'vista'` : sql`estado in ('vista', 'viendo')`;

  // No la espero: si faltan repartos se completan en segundo plano y aparecen
  // en "actores más vistos" la próxima vez, sin demorar esta carga.
  void completarReparto().catch(() => {});

  const mesesDelGrafico = rangoMeses(anio);
  const desde = mesesDelGrafico[0];
  const hasta = mesesDelGrafico[mesesDelGrafico.length - 1];

  const [vistas, minutosPelis, episodios, generos, promedio, diferencias, anios, meses, actores, minutosMes, titulosMes, seriesRecord, peliRecord] = await Promise.all([
    sql<{ media: Media; n: number }[]>`
      select media, count(*)::int as n from ${mis.titulos()}
      where estado = 'vista' ${enAnio(terminado())} group by media`,
    sql<{ m: number }[]>`
      select coalesce(sum(duracion), 0)::int as m from ${mis.titulos()}
      where media = 'movie' and estado = 'vista' ${enAnio(terminado())}`,
    sql<{ n: number; m: number; series: number }[]>`
      select count(*)::int as n, coalesce(sum(coalesce(e.duracion, t.duracion, 60)), 0)::int as m,
        count(distinct e.tv_id)::int as series
      from ${mis.episodios_vistos("e")}
      left join ${mis.titulos("t")} on t.media = 'tv' and t.tmdb_id = e.tv_id
      where true ${enAnio(sql`e.visto_en`)}`,
    sql<{ genero: string; cantidad: number; total: number; nota: number | null; poster: string | null }[]>`
      select g as genero,
             count(*)::int as cantidad,
             (sum(count(*)) over ())::int as total,
             round(avg(nota)::numeric, 1)::float as nota,
             (array_agg(poster order by nota desc nulls last, actualizado_en desc) filter (where poster is not null))[1] as poster
      from ${mis.titulos()}, unnest(generos) as g
      where ${generoEstados} ${enAnio(fechaNota())}
      group by g order by cantidad desc, nota desc nulls last limit 8`,
    sql<{ mio: number | null; tmdb: number | null; n: number }[]>`
      select round(avg(nota)::numeric, 1)::float as mio,
             round(avg(puntaje_tmdb)::numeric, 1)::float as tmdb,
             count(*)::int as n
      from ${mis.titulos()} where nota is not null and puntaje_tmdb is not null ${enAnio(fechaNota())}`,
    sql<{ media: Media; tmdb_id: number; titulo: string; poster: string | null; nota: number; puntaje_tmdb: number }[]>`
      select media, tmdb_id, titulo, poster, nota, puntaje_tmdb from ${mis.titulos()}
      where nota is not null and puntaje_tmdb is not null ${enAnio(fechaNota())}
      order by abs(nota - puntaje_tmdb) desc limit 3`,
    sql<{ anio: number }[]>`
      select distinct extract(year from f at time zone ${TZ})::int as anio from (
        select terminado_en as f from ${mis.titulos()} where terminado_en is not null
        union all select visto_en from ${mis.episodios_vistos()}
      ) x order by anio desc`,
    sql<{ mes: string; minutos: number }[]>`
      select mes, sum(m)::int as minutos from (
        select to_char(e.visto_en at time zone ${TZ}, 'YYYY-MM') as mes,
               coalesce(e.duracion, t.duracion, 60) as m, e.visto_en as f
        from ${mis.episodios_vistos("e")} left join ${mis.titulos("t")} on t.media = 'tv' and t.tmdb_id = e.tv_id
        union all
        select to_char(terminado_en at time zone ${TZ}, 'YYYY-MM'), coalesce(duracion, 0), terminado_en
        from ${mis.titulos()} where media = 'movie' and estado = 'vista' and terminado_en is not null
      ) x where true ${enAnio(sql`f`)}
      group by mes order by minutos desc limit 1`,
    sql<{ id: number; nombre: string; foto: string | null; cantidad: number }[]>`
      select (a->>'id')::int as id, max(a->>'nombre') as nombre, max(a->>'foto') as foto, count(*)::int as cantidad
      from ${mis.titulos()}, jsonb_array_elements(coalesce(reparto, '[]'::jsonb)) as a
      where ${generoEstados} ${enAnio(fechaNota())}
      group by (a->>'id')::int
      having count(*) > 1
      order by cantidad desc, nombre limit 5`,
    sql<{ mes: string; minutos: number }[]>`
      select mes, sum(m)::int as minutos from (
        select to_char(e.visto_en at time zone ${TZ}, 'YYYY-MM') as mes, coalesce(e.duracion, t.duracion, 60) as m
        from ${mis.episodios_vistos("e")} left join ${mis.titulos("t")} on t.media = 'tv' and t.tmdb_id = e.tv_id
        union all
        select to_char(terminado_en at time zone ${TZ}, 'YYYY-MM'), coalesce(duracion, 0)
        from ${mis.titulos()} where media = 'movie' and estado = 'vista' and terminado_en is not null
      ) x where mes between ${desde} and ${hasta}
      group by mes`,
    sql<{ mes: string; n: number }[]>`
      select to_char(terminado_en at time zone ${TZ}, 'YYYY-MM') as mes, count(*)::int as n
      from ${mis.titulos()} where estado = 'vista' and terminado_en is not null
        and to_char(terminado_en at time zone ${TZ}, 'YYYY-MM') between ${desde} and ${hasta}
      group by mes`,
    sql<{ tmdb_id: number; titulo: string; poster: string | null; caps: number; minutos: number; dias_distintos: number; dias: number }[]>`
      select t.tmdb_id, t.titulo, t.poster,
        count(*)::int as caps,
        coalesce(sum(coalesce(e.duracion, t.duracion, 60)), 0)::int as minutos,
        count(distinct (e.visto_en at time zone ${TZ})::date)::int as dias_distintos,
        ((max(e.visto_en at time zone ${TZ}))::date - (min(e.visto_en at time zone ${TZ}))::date + 1)::int as dias
      from ${mis.titulos("t")} join ${mis.episodios_vistos("e")} on e.tv_id = t.tmdb_id
      where t.media = 'tv' and t.estado = 'vista' ${enAnio(sql`t.terminado_en`)}
      group by t.tmdb_id, t.titulo, t.poster`,
    sql<{ tmdb_id: number; titulo: string; poster: string | null; duracion: number }[]>`
      select tmdb_id, titulo, poster, duracion from ${mis.titulos()}
      where media = 'movie' and estado = 'vista' and duracion is not null ${enAnio(terminado())}
      order by duracion desc limit 1`,
  ]);
  const minPorMes = new Map(minutosMes.map((m) => [m.mes, m.minutos]));
  const titPorMes = new Map(titulosMes.map((m) => [m.mes, m.n]));

  const series = vistas.find((v) => v.media === "tv")?.n ?? 0;
  const pelis = vistas.find((v) => v.media === "movie")?.n ?? 0;

  return {
    vistas: { total: series + pelis, series, pelis },
    capitulos: episodios[0]?.n ?? 0,
    seriesConCapitulos: episodios[0]?.series ?? 0,
    minutos: (minutosPelis[0]?.m ?? 0) + (episodios[0]?.m ?? 0),
    generos: generos.map((g) => ({
      genero: g.genero,
      cantidad: g.cantidad,
      porcentaje: g.total > 0 ? Math.round((g.cantidad / g.total) * 100) : 0,
      nota: g.nota,
      poster: g.poster,
    })),
    promedio: { mio: promedio[0]?.mio ?? null, tmdb: promedio[0]?.tmdb ?? null, cantidad: promedio[0]?.n ?? 0 },
    diferencias: diferencias.map((d) => ({
      media: d.media,
      id: d.tmdb_id,
      titulo: d.titulo,
      poster: d.poster,
      nota: d.nota,
      tmdb: d.puntaje_tmdb,
    })),
    porMes: mesesDelGrafico.map((mes) => ({ mes, minutos: minPorMes.get(mes) ?? 0, titulos: titPorMes.get(mes) ?? 0 })),
    anios: anios.map((a) => a.anio),
    mesRecord: meses[0] && meses[0].minutos > 0 ? meses[0] : null,
    actores,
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
