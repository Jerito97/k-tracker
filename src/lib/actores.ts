import "server-only";
import { mio } from "./mio";
import { getPersona } from "./tmdb";
import { hoy, sumarDias } from "./fechas";
import type { ActorSeguido, Credito, TituloResumen } from "./types";

/** Ids de los actores que sigo (para "Solo las que prometen"). */
export async function idsSeguidos(): Promise<Set<number>> {
  return new Set((await getSeguidos()).map((a) => a.id));
}

export async function getSeguidos(): Promise<ActorSeguido[]> {
  const { sql, mis } = await mio();
  return sql<ActorSeguido[]>`select id, nombre, foto from ${mis.actores_seguidos()} order by seguido_en desc`;
}

export async function sigo(id: number): Promise<boolean> {
  const { sql, mis } = await mio();
  const [f] = await sql`select 1 from ${mis.actores_seguidos()} where id = ${id}`;
  return Boolean(f);
}

export async function seguir(a: ActorSeguido): Promise<void> {
  const { sql, yo } = await mio();
  await sql`
    insert into actores_seguidos (usuario_id, id, nombre, foto) values (${yo}, ${a.id}, ${a.nombre}, ${a.foto})
    on conflict (usuario_id, id) do update set nombre = excluded.nombre, foto = excluded.foto`;
}

export async function dejarDeSeguir(id: number): Promise<void> {
  const { sql, yo } = await mio();
  await sql`delete from actores_seguidos where usuario_id = ${yo} and id = ${id}`;
}

export interface ObraDeActor extends Credito {
  actor: string;
}

/**
 * Todo lo coreano de los actores que sigo (la filmografía de TMDB se cachea un
 * día). Si alguno falla, sigue con los demás.
 */
async function obrasDeSeguidos(): Promise<ObraDeActor[]> {
  const seguidos = await getSeguidos();
  if (seguidos.length === 0) return [];
  const porActor = await Promise.all(
    seguidos.map((a) =>
      getPersona(a.id)
        .then((p) => p.creditos.map((c) => ({ ...c, actor: a.nombre })))
        .catch(() => [] as ObraDeActor[])
    )
  );
  return porActor.flat();
}

/** Para marcar en Explorar los títulos donde actúa alguien que sigo: "media:id" → nombre(s). */
export async function mapaDeSeguidos(): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const o of await obrasDeSeguidos().catch(() => [])) {
    const k = `${o.media}:${o.id}`;
    const antes = out.get(k);
    if (!antes) out.set(k, o.actor);
    else if (!antes.split(" · ").includes(o.actor)) out.set(k, `${antes} · ${o.actor}`);
  }
  return out;
}

/** Lo que se viene y lo que salió hace poco (60 días) de los actores que sigo, del más cercano a hoy. */
export async function novedadesDeSeguidos(): Promise<(TituloResumen & { actor: string })[]> {
  const h = hoy();
  const desde = sumarDias(h, -60);
  const vistos = new Map<string, TituloResumen & { actor: string }>();
  for (const o of await obrasDeSeguidos()) {
    if (!o.fecha || o.fecha < desde) continue;
    const k = `${o.media}:${o.id}`;
    const antes = vistos.get(k);
    if (antes) {
      if (!antes.actor.split(" · ").includes(o.actor)) antes.actor += ` · ${o.actor}`;
      continue;
    }
    const { personaje: _p, ...resumen } = o;
    vistos.set(k, resumen);
  }
  // Primero lo que viene (más cercano primero), después lo reciente (más nuevo primero).
  const lista = [...vistos.values()];
  const futuro = lista.filter((t) => t.fecha > h).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const reciente = lista.filter((t) => t.fecha <= h).sort((a, b) => b.fecha.localeCompare(a.fecha));
  return [...futuro, ...reciente].slice(0, 20);
}
