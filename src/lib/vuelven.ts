import "server-only";
import { mio } from "./mio";
import { getDetalle } from "./tmdb";
import { diaArgentina, fechaCorta, hoy } from "./fechas";
import type { TituloResumen } from "./types";

export interface Vuelta {
  temporada: number;
  /** Fecha de estreno de la temporada nueva, si TMDB la tiene. */
  fecha: string | null;
}

/** Texto corto para la insignia: "Vuelve: T2 · 12 mar", "T2 confirmada", "T2 ya salió". */
export function textoVuelta(v: Vuelta, h = hoy()): string {
  if (!v.fecha) return `T${v.temporada} confirmada`;
  if (v.fecha > h) return `Vuelve: T${v.temporada} · ${fechaCorta(v.fecha, true)}`;
  return `T${v.temporada} ya salió`;
}

/** De a pocos, para no pedirle a TMDB decenas de fichas a la vez. */
async function enLotes<T, R>(items: T[], tamano: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += tamano) out.push(...(await Promise.all(items.slice(i, i + tamano).map(fn))));
  return out;
}

/**
 * Series que ya vi y que tienen una temporada nueva (anunciada, por salir o ya
 * estrenada después de que las terminé). Clave: id de TMDB de la serie.
 *
 * Cuenta como nueva una temporada posterior a la última de la que marqué
 * capítulos; si no marqué capítulos, una a partir de la 2 que se estrene
 * después del día en que la terminé (o que todavía no tenga fecha).
 */
export async function getVuelven(): Promise<Map<number, Vuelta & { serie: TituloResumen }>> {
  const { sql, mis } = await mio();
  type Fila = {
    tmdb_id: number;
    titulo: string;
    titulo_original: string | null;
    poster: string | null;
    terminado_en: Date | null;
    max_temporada: number | null;
  };
  const series = await sql<Fila[]>`
    select t.tmdb_id, t.titulo, t.titulo_original, t.poster, t.terminado_en,
      (select max(temporada) from ${mis.episodios_vistos("e")} where e.tv_id = t.tmdb_id) as max_temporada
    from ${mis.titulos("t")} where t.media = 'tv' and t.estado = 'vista'`;

  const out = new Map<number, Vuelta & { serie: TituloResumen }>();
  await enLotes(series, 8, async (s) => {
    const d = await getDetalle("tv", s.tmdb_id).catch(() => null);
    if (!d) return;
    // Series terminadas o canceladas no vuelven.
    if (d.estadoProduccion === "Finalizada" || d.estadoProduccion === "Cancelada") return;
    const fin = s.terminado_en ? diaArgentina(s.terminado_en.toISOString()) : null;
    const nueva = [...d.temporadas, ...d.temporadasAnunciadas]
      .filter((t) => t.numero > 0)
      .sort((a, b) => a.numero - b.numero)
      .find((t) =>
        s.max_temporada != null
          ? t.numero > s.max_temporada
          : t.numero > 1 && (!t.fecha || (fin != null && t.fecha > fin))
      );
    if (!nueva) return;
    out.set(s.tmdb_id, {
      temporada: nueva.numero,
      fecha: nueva.fecha,
      serie: {
        media: "tv",
        id: s.tmdb_id,
        titulo: s.titulo,
        tituloOriginal: s.titulo_original ?? "",
        fecha: nueva.fecha ?? "",
        poster: s.poster,
        fondo: d.fondo,
        puntaje: null,
        estado: "vista",
      },
    });
  });
  return out;
}
