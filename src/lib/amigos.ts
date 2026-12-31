import "server-only";
import { db } from "./db";
import { diaArgentina } from "./fechas";
import type { Estado, Media } from "./types";
import { usuarioActual } from "./usuario";

/**
 * Lo del resto de la gente. En esta app todos ven la lista, las notas y las
 * reseñas de todos (lo dice el link de invitación), así que acá se lee sin
 * filtrar por usuario; es el único lugar que lo hace, y solo lee.
 */

const TZ = "America/Argentina/Buenos_Aires";
/** Más que esto en un mismo día es una carga de golpe: va en un solo renglón. */
const MAX_POR_DIA = 3;
const NOVEDADES = 20;

export interface TituloAmigo {
  media: Media;
  id: number;
  titulo: string;
  poster: string | null;
}

export interface Amigo {
  id: number;
  nombre: string;
  viendo: (TituloAmigo & { vistos: number; total: number | null }) | null;
}

/** Si hay alguien más anotado: decide si se ve la pestaña Amigos. */
export async function hayAmigos(): Promise<boolean> {
  const [sql, yo] = await Promise.all([db(), usuarioActual()]);
  const [{ hay }] = await sql<{ hay: boolean }[]>`select exists (select 1 from usuarios where id <> ${yo.id}) as hay`;
  return hay;
}

/** Cada persona con lo último que estuvo mirando. */
export async function getAmigos(): Promise<Amigo[]> {
  const [sql, yo] = await Promise.all([db(), usuarioActual()]);
  const filas = await sql<
    { uid: number; nombre: string; media: Media | null; tmdb_id: number; titulo: string; poster: string | null; vistos: number; total: number | null }[]
  >`
    select u.id as uid, u.nombre, v.media, v.tmdb_id, v.titulo, v.poster, v.vistos, v.total_episodios as total
    from usuarios u left join lateral (
      select t.media, t.tmdb_id, t.titulo, t.poster, t.total_episodios, e.vistos,
             greatest(e.ultimo, t.agregado_en) as cuando
      from titulos t left join lateral (
        select count(*)::int as vistos, max(visto_en) as ultimo from episodios_vistos e
        where e.usuario_id = t.usuario_id and t.media = 'tv' and e.tv_id = t.tmdb_id
      ) e on true
      where t.usuario_id = u.id and t.estado = 'viendo'
      order by cuando desc limit 1
    ) v on true
    where u.id <> ${yo.id}
    order by v.cuando desc nulls last, lower(u.nombre)`;
  return filas.map((f) => ({
    id: f.uid,
    nombre: f.nombre,
    viendo: f.media
      ? { media: f.media, id: f.tmdb_id, titulo: f.titulo, poster: f.poster, vistos: f.vistos, total: f.total }
      : null,
  }));
}

export type Accion = "termino" | "empezo" | "dejo";

export interface Novedad {
  quien: { id: number; nombre: string };
  accion: Accion;
  /** YYYY-MM-DD, hora de Argentina. */
  dia: string;
  titulo: TituloAmigo;
  nota: number | null;
  mio: { estado: Estado; nota: number | null } | null;
  /** Cuántos títulos junta el renglón: más de 1 si los cargó de golpe. */
  cantidad: number;
}

/** Lo que fueron empezando, terminando y dejando, de lo más nuevo a lo más viejo. */
export async function getNovedades(): Promise<Novedad[]> {
  const [sql, yo] = await Promise.all([db(), usuarioActual()]);
  const filas = await sql<
    {
      uid: number; nombre: string; accion: Accion; dia: string; cantidad: number;
      media: Media; tmdb_id: number; titulo: string; poster: string | null; nota: number | null;
      mi_estado: Estado | null; mi_nota: number | null;
    }[]
  >`
    with hechos as (
      select t.*, case t.estado when 'vista' then 'termino' when 'viendo' then 'empezo' else 'dejo' end as accion,
        case t.estado
          when 'vista' then t.terminado_en
          when 'viendo' then coalesce(
            (select min(e.visto_en) from episodios_vistos e
             where e.usuario_id = t.usuario_id and t.media = 'tv' and e.tv_id = t.tmdb_id), t.agregado_en)
          else t.actualizado_en
        end as cuando
      from titulos t where t.usuario_id <> ${yo.id} and t.estado <> 'para_ver'
    ), dias as (
      select *, to_char(cuando at time zone ${TZ}, 'YYYY-MM-DD') as dia from hechos where cuando is not null
    ), contados as (
      select *, (count(*) over w)::int as cantidad,
        row_number() over (w order by nota desc nulls last, cuando desc) as orden
      from dias window w as (partition by usuario_id, accion, dia)
    )
    select c.usuario_id as uid, u.nombre, c.accion, c.dia, c.media, c.tmdb_id, c.titulo, c.poster, c.nota,
      case when c.cantidad > ${MAX_POR_DIA} then c.cantidad else 1 end as cantidad,
      m.estado as mi_estado, m.nota as mi_nota
    from contados c
    join usuarios u on u.id = c.usuario_id
    left join titulos m on m.usuario_id = ${yo.id} and m.media = c.media and m.tmdb_id = c.tmdb_id
    where c.cantidad <= ${MAX_POR_DIA} or c.orden = 1
    order by c.cuando desc limit ${NOVEDADES}`;
  return filas.map((f) => ({
    quien: { id: f.uid, nombre: f.nombre },
    accion: f.accion,
    dia: f.dia,
    titulo: { media: f.media, id: f.tmdb_id, titulo: f.titulo, poster: f.poster },
    nota: f.nota,
    mio: f.mi_estado ? { estado: f.mi_estado, nota: f.mi_nota } : null,
    cantidad: f.cantidad,
  }));
}

export interface TituloDePerfil extends TituloAmigo {
  tituloOriginal: string | null;
  fecha: string | null;
  puntaje: number | null;
  estado: Estado;
  nota: number | null;
  mio: { estado: Estado; nota: number | null } | null;
}

/** La lista entera de otra persona, con lo que yo hice con cada título. */
export async function getPerfil(id: number): Promise<{ nombre: string; titulos: TituloDePerfil[] } | null> {
  const [sql, yo] = await Promise.all([db(), usuarioActual()]);
  if (id === yo.id) return null;
  const [[u], filas] = await Promise.all([
    sql<{ nombre: string }[]>`select nombre from usuarios where id = ${id}`,
    sql<
      {
        media: Media; tmdb_id: number; titulo: string; titulo_original: string | null; poster: string | null;
        fecha: string | null; puntaje_tmdb: number | null; estado: Estado; nota: number | null;
        mi_estado: Estado | null; mi_nota: number | null;
      }[]
    >`
      select t.media, t.tmdb_id, t.titulo, t.titulo_original, t.poster, t.fecha, t.puntaje_tmdb, t.estado, t.nota,
        m.estado as mi_estado, m.nota as mi_nota
      from titulos t
      left join titulos m on m.usuario_id = ${yo.id} and m.media = t.media and m.tmdb_id = t.tmdb_id
      where t.usuario_id = ${id}
      order by coalesce(t.terminado_en, t.actualizado_en) desc`,
  ]);
  if (!u) return null;
  return {
    nombre: u.nombre,
    titulos: filas.map((f) => ({
      media: f.media,
      id: f.tmdb_id,
      titulo: f.titulo,
      tituloOriginal: f.titulo_original,
      poster: f.poster,
      fecha: f.fecha,
      puntaje: f.puntaje_tmdb,
      estado: f.estado,
      nota: f.nota,
      mio: f.mi_estado ? { estado: f.mi_estado, nota: f.mi_nota } : null,
    })),
  };
}

export interface Opinion {
  id: number;
  nombre: string;
  estado: Estado;
  nota: number | null;
  resena: string | null;
  /** YYYY-MM-DD, si la terminó. */
  dia: string | null;
  vistos: number;
  total: number | null;
}

/** Qué hizo cada persona con un título, para su ficha. Primero quienes la vieron. */
export async function getOpiniones(media: Media, id: number): Promise<Opinion[]> {
  const [sql, yo] = await Promise.all([db(), usuarioActual()]);
  const filas = await sql<
    { uid: number; nombre: string; estado: Estado; nota: number | null; resena: string | null; terminado_en: Date | null; vistos: number; total: number | null }[]
  >`
    select u.id as uid, u.nombre, t.estado, t.nota, t.resena, t.terminado_en, t.total_episodios as total,
      (select count(*)::int from episodios_vistos e
       where e.usuario_id = t.usuario_id and t.media = 'tv' and e.tv_id = t.tmdb_id) as vistos
    from titulos t join usuarios u on u.id = t.usuario_id
    where t.media = ${media} and t.tmdb_id = ${id} and t.usuario_id <> ${yo.id}
    order by array_position(array['vista', 'viendo', 'abandonada', 'para_ver'], t.estado), t.nota desc nulls last, lower(u.nombre)`;
  return filas.map((f) => ({
    id: f.uid,
    nombre: f.nombre,
    estado: f.estado,
    nota: f.nota,
    resena: f.resena,
    dia: f.terminado_en ? diaArgentina(new Date(f.terminado_en).toISOString()) : null,
    vistos: f.vistos,
    total: f.total,
  }));
}

export interface Coincidencia {
  nombre: string;
  /** Cuántas de las que terminé ese año vio también, y en cuántas pusimos casi la misma nota. */
  comunes: number;
  parecidas: number;
  /** La que más nos gustó a los dos. */
  favorita: TituloAmigo | null;
}

/** Con quién coincidí más entre lo que terminé en un año. */
export async function getCoincidencia(anio: number): Promise<Coincidencia | null> {
  const [sql, yo] = await Promise.all([db(), usuarioActual()]);
  const filas = await sql<{ uid: number; nombre: string; media: Media; id: number; titulo: string; poster: string | null; mia: number | null; suya: number | null }[]>`
    select u.id as uid, u.nombre, m.media, m.tmdb_id as id, m.titulo, m.poster, m.nota as mia, t.nota as suya
    from titulos m
    join titulos t on t.media = m.media and t.tmdb_id = m.tmdb_id and t.usuario_id <> m.usuario_id and t.estado = 'vista'
    join usuarios u on u.id = t.usuario_id
    where m.usuario_id = ${yo.id} and m.estado = 'vista'
      and extract(year from m.terminado_en at time zone ${TZ}) = ${anio}`;
  const porPersona = new Map<number, (typeof filas)[number][]>();
  for (const f of filas) porPersona.set(f.uid, [...(porPersona.get(f.uid) ?? []), f]);
  const conMas = [...porPersona.values()].sort((a, b) => b.length - a.length || a[0].uid - b[0].uid)[0];
  if (!conMas || conMas.length < 2) return null;
  const conNotas = conMas.filter((f) => f.mia != null && f.suya != null);
  const f = conNotas.filter((x) => x.mia! >= 7 && x.suya! >= 7).sort((a, b) => b.mia! + b.suya! - a.mia! - a.suya!)[0];
  return {
    nombre: conMas[0].nombre,
    comunes: conMas.length,
    parecidas: conNotas.filter((x) => Math.abs(x.mia! - x.suya!) <= 1).length,
    favorita: f ? { media: f.media, id: f.id, titulo: f.titulo, poster: f.poster } : null,
  };
}

/** Cuánto me parezco a alguien, según las notas de lo que puntuamos los dos. */
export interface Parecido {
  nombre: string;
  porciento: number;
  comunes: number;
  /** La que más amamos los dos, o en la que más nos peleamos. */
  titulo: TituloAmigo | null;
}

/** Con menos en común que esto, el porcentaje es casualidad. */
const COMUNES_MIN = 3;

/**
 * Para Tu ADN: con quién coincido más, con quién menos, y todo lo que vio el resto
 * (`otros`, como "tv:123"), para saber qué vi solamente yo.
 */
export async function getParecidos(): Promise<{ gemelo: Parecido | null; opuesto: Parecido | null; otros: Set<string> }> {
  const [sql, yo] = await Promise.all([db(), usuarioActual()]);
  const [filas, vistas] = await Promise.all([
    sql<{ uid: number; nombre: string; media: Media; id: number; titulo: string; poster: string | null; mia: number; suya: number }[]>`
      select u.id as uid, u.nombre, m.media, m.tmdb_id as id, m.titulo, m.poster, m.nota as mia, t.nota as suya
      from titulos m
      join titulos t on t.media = m.media and t.tmdb_id = m.tmdb_id and t.usuario_id <> m.usuario_id and t.nota is not null
      join usuarios u on u.id = t.usuario_id
      where m.usuario_id = ${yo.id} and m.nota is not null`,
    sql<{ clave: string }[]>`
      select distinct media || ':' || tmdb_id as clave from titulos where usuario_id <> ${yo.id} and estado in ('vista', 'viendo')`,
  ]);
  const porPersona = new Map<number, (typeof filas)[number][]>();
  for (const f of filas) porPersona.set(f.uid, [...(porPersona.get(f.uid) ?? []), f]);
  const gente = [...porPersona.values()]
    .filter((fs) => fs.length >= COMUNES_MIN)
    .map((fs) => {
      const distancia = fs.reduce((n, f) => n + Math.abs(f.mia - f.suya), 0) / fs.length;
      return { fs, porciento: Math.max(0, Math.round(100 - distancia * 15)) };
    })
    .sort((a, b) => b.porciento - a.porciento || b.fs.length - a.fs.length);
  const arma = ({ fs, porciento }: (typeof gente)[number], f: (typeof filas)[number] | undefined): Parecido => ({
    nombre: fs[0].nombre,
    porciento,
    comunes: fs.length,
    titulo: f ? { media: f.media, id: f.id, titulo: f.titulo, poster: f.poster } : null,
  });
  const primero = gente[0];
  const ultimo = gente[gente.length - 1];
  return {
    gemelo: primero
      ? arma(primero, primero.fs.filter((f) => f.mia >= 8 && f.suya >= 8).sort((a, b) => b.mia + b.suya - a.mia - a.suya)[0])
      : null,
    opuesto:
      ultimo && ultimo.porciento < primero.porciento
        ? arma(ultimo, ultimo.fs.filter((f) => Math.abs(f.mia - f.suya) >= 2).sort((a, b) => Math.abs(b.mia - b.suya) - Math.abs(a.mia - a.suya))[0])
        : null,
    otros: new Set(vistas.map((v) => v.clave)),
  };
}
