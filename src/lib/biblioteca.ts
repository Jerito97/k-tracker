import "server-only";
import { mio } from "./mio";
import { capitulosEmitidos, getDetalle, getTemporada } from "./tmdb";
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
  /** Si el estado lo elegí yo; si no, lo está cambiando la app al marcar capítulos. */
  aMano?: boolean;
}

export async function guardarEntrada(media: Media, id: number, cambios: Cambios): Promise<Entrada> {
  const { sql, yo } = await mio();
  const d = await getDetalle(media, id);
  const actual = await getEntrada(media, id);

  const estado: Estado =
    cambios.estado ?? actual?.estado ?? (cambios.nota != null ? "vista" : "para_ver");
  const nota = cambios.nota !== undefined ? cambios.nota : actual?.nota ?? null;
  const resena = cambios.resena !== undefined ? cambios.resena : actual?.resena ?? null;

  const cierre = cambios.estado && cambios.aMano ? "a_mano" : null;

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
      titulo, titulo_original, poster, fecha, generos, duracion, total_episodios, puntaje_tmdb, reparto, cierre,
      terminado_en
    ) values (
      ${yo}, ${media}, ${id}, ${estado}, ${nota}, ${resena},
      ${snapshot.titulo}, ${snapshot.titulo_original}, ${snapshot.poster}, ${snapshot.fecha},
      ${sql.array(snapshot.generos)}, ${snapshot.duracion}, ${snapshot.total_episodios}, ${snapshot.puntaje_tmdb},
      ${sql.json(snapshot.reparto)}, ${cierre},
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
      cierre = coalesce(excluded.cierre, titulos.cierre),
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
    // Lo que estoy viendo va por el último capítulo que marqué: así, si alterno varias, arriba queda la última.
    "":
      estado === "viendo" && !q.trim()
        ? sql`(select max(e.visto_en) from ${mis.episodios_vistos("e")} where media = 'tv' and e.tv_id = tmdb_id) desc nulls last, actualizado_en desc`
        : sql`coalesce(terminado_en, actualizado_en) desc`,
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

/** De las series que estoy viendo, la del último capítulo que marqué. */
export async function ultimaQueVi(): Promise<number | null> {
  const { sql, mis } = await mio();
  const [f] = await sql<{ id: number }[]>`
    select e.tv_id as id from ${mis.episodios_vistos("e")}
    join ${mis.titulos("t")} on t.media = 'tv' and t.tmdb_id = e.tv_id and t.estado = 'viendo'
    order by e.visto_en desc limit 1`;
  return f?.id ?? null;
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

/** ¿Vi todo lo que hay hasta la última temporada que se estrenó? Una anunciada no cuenta. */
async function completa(tvId: number, vistos: Set<string>): Promise<boolean> {
  const d = await getDetalle("tv", tvId);
  if (!d.ultimoEpisodio || vistos.size < capitulosEmitidos(d)) return false;
  const { temporada } = d.ultimoEpisodio;
  const estrenadas = d.temporadas.filter((t) => t.numero > 0 && t.numero <= temporada);
  const listas = await Promise.all(estrenadas.map((t) => getTemporada(tvId, t.numero)));
  if (listas.length === 0 || listas.some((l) => l.length === 0)) return false;
  const p = d.proximoEpisodio;
  const faltaUno = p && p.temporada === temporada && !vistos.has(`${p.temporada}-${p.episodio}`);
  return !faltaUno && listas.flat().every((e) => vistos.has(`${e.temporada}-${e.episodio}`));
}

/** Pasa a Vista una serie que estoy viendo, con la fecha del último capítulo que marqué. Devuelve el título si la cerró. */
async function cerrarSiTermine(tvId: number): Promise<string | null> {
  const { sql, mis, yo } = await mio();
  const vistos = (await episodiosVistosPorSerie([tvId])).get(tvId)!;
  if (!(await completa(tvId, vistos))) return null;
  const [f] = await sql<{ titulo: string }[]>`
    update titulos set estado = 'vista', cierre = 'sola', actualizado_en = now(),
      terminado_en = coalesce((select max(e.visto_en) from ${mis.episodios_vistos("e")} where e.tv_id = ${tvId}), now())
    where usuario_id = ${yo} and media = 'tv' and tmdb_id = ${tvId} and estado = 'viendo' returning titulo`;
  return f?.titulo ?? null;
}

/**
 * Las que terminé y quedaron en Viendo (de antes de que se cerraran solas, o
 * porque TMDB no respondió). Si volví una a Viendo a mano, no la toca.
 */
export async function cerrarTerminadas(): Promise<void> {
  try {
    const { sql, mis } = await mio();
    const filas = await sql<{ id: number }[]>`
      select tmdb_id as id from ${mis.titulos()}
      where media = 'tv' and estado = 'viendo' and cierre is null
        and tmdb_id in (select tv_id from ${mis.episodios_vistos()})`;
    await Promise.all(filas.map((f) => cerrarSiTermine(f.id).catch(() => null)));
  } catch {
    /* es una puesta al día: la página se arma igual */
  }
}

/** Marca o desmarca. Si con eso terminé la serie, devuelve su título. */
export async function marcarEpisodios(tvId: number, episodios: EpisodioMarca[], visto: boolean): Promise<string | null> {
  if (episodios.length === 0) return null;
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
    // El capítulo ya quedó guardado: si TMDB no responde, se cierra la próxima vez que abra Mi lista.
    return cerrarSiTermine(tvId).catch(() => null);
  } else {
    for (const e of episodios) {
      await sql`delete from episodios_vistos
        where usuario_id = ${yo} and tv_id = ${tvId} and temporada = ${e.temporada} and episodio = ${e.episodio}`;
    }
    // Me arrepentí: si se había cerrado sola, vuelve a Viendo.
    await sql`
      update titulos set estado = 'viendo', cierre = null, terminado_en = null, actualizado_en = now()
      where usuario_id = ${yo} and media = 'tv' and tmdb_id = ${tvId} and estado = 'vista' and cierre = 'sola'`;
    return null;
  }
}
