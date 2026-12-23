import "server-only";
import { mio } from "./mio";
import { getDetalle } from "./tmdb";
import type { Media, TituloResumen } from "./types";

export interface Recomendacion extends TituloResumen {
  /** Título mío que la originó ("Por Queen of Tears"). */
  por: string;
}

/**
 * Recomendaciones a partir de lo que calificé con 8 o más (o, si todavía hay
 * pocas notas, de lo último que vi). Junta las recomendaciones de TMDB de cada
 * uno, saca lo que ya está en mi lista y prioriza lo que se repite y lo que
 * sale de mis notas más altas.
 */
export async function getParaVos(): Promise<Recomendacion[]> {
  const { sql, mis } = await mio();
  const [semillas, mios] = await Promise.all([
    sql<{ media: Media; tmdb_id: number; titulo: string; nota: number | null }[]>`
      (select media, tmdb_id, titulo, nota from ${mis.titulos()}
        where nota >= 8 order by nota desc, coalesce(terminado_en, actualizado_en) desc limit 8)
      union all
      (select media, tmdb_id, titulo, null from ${mis.titulos()}
        where nota is null and estado in ('vista', 'viendo')
        order by coalesce(terminado_en, actualizado_en) desc limit 4)`,
    sql<{ media: Media; tmdb_id: number }[]>`select media, tmdb_id from ${mis.titulos()}`,
  ]);
  // Con suficientes notas altas, solo uso esas.
  const conNota = semillas.filter((s) => s.nota !== null);
  const base = conNota.length >= 3 ? conNota : semillas;
  if (base.length === 0) return [];

  const enLista = new Set(mios.map((m) => `${m.media}:${m.tmdb_id}`));
  const puntos = new Map<string, { t: TituloResumen; puntos: number; por: string; mejor: number }>();

  const detalles = await Promise.all(base.map((s) => getDetalle(s.media, s.tmdb_id).catch(() => null)));
  detalles.forEach((d, i) => {
    if (!d) return;
    const semilla = base[i];
    const peso = semilla.nota ? semilla.nota - 6 : 1; // 10 → 4, 8 → 2, sin nota → 1
    d.similares.forEach((t, pos) => {
      const k = `${t.media}:${t.id}`;
      if (enLista.has(k)) return;
      const p = peso * (1 - pos / 24); // las primeras recomendaciones pesan un poco más
      const prev = puntos.get(k);
      if (!prev) puntos.set(k, { t, puntos: p, por: semilla.titulo, mejor: p });
      else {
        prev.puntos += p;
        if (p > prev.mejor) {
          prev.mejor = p;
          prev.por = semilla.titulo;
        }
      }
    });
  });

  return [...puntos.values()]
    .sort((a, b) => b.puntos - a.puntos || (b.t.puntaje ?? 0) - (a.t.puntaje ?? 0))
    .slice(0, 15)
    .map(({ t, por }) => ({ ...t, estado: null, por }));
}
