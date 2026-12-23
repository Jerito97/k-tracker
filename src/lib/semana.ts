import "server-only";
import { mio } from "./mio";
import { getDetalle, getTemporada } from "./tmdb";
import { hoy, sumarDias } from "./fechas";

export interface EstrenoSemana {
  tvId: number;
  titulo: string;
  tituloOriginal: string | null;
  poster: string | null;
  temporada: number;
  episodio: number;
  nombre: string;
  /** Ya lo marqué como visto. */
  visto: boolean;
}

export interface DiaSemana {
  fecha: string;
  estrenos: EstrenoSemana[];
}

/**
 * Capítulos que salen de hoy a 6 días, de las series que estoy viendo o tengo para ver.
 * Usa la ficha y las temporadas de TMDB (en caché), así que es barato.
 */
export async function getSemana(soloViendo = false): Promise<DiaSemana[]> {
  const { sql, mis } = await mio();
  const estados = soloViendo ? ["viendo"] : ["viendo", "para_ver"];
  const series = await sql<{ tmdb_id: number; titulo: string; titulo_original: string | null; poster: string | null }[]>`
    select tmdb_id, titulo, titulo_original, poster from ${mis.titulos()}
    where media = 'tv' and estado = any(${sql.array(estados)}::text[])`;
  if (series.length === 0) return [];

  const desde = hoy();
  const hasta = sumarDias(desde, 6);
  const vistos = new Set(
    (
      await sql<{ tv_id: number; temporada: number; episodio: number }[]>`
        select tv_id, temporada, episodio from ${mis.episodios_vistos()}
        where tv_id = any(${sql.array(series.map((s) => s.tmdb_id))}::int[])`
    ).map((v) => `${v.tv_id}-${v.temporada}-${v.episodio}`)
  );

  const porSerie = await Promise.all(
    series.map(async (s) => {
      try {
        const d = await getDetalle("tv", s.tmdb_id);
        const temporadas = new Set<number>();
        if (d.proximoEpisodio?.fecha && d.proximoEpisodio.fecha <= hasta) temporadas.add(d.proximoEpisodio.temporada);
        if (d.ultimoEpisodio?.fecha && d.ultimoEpisodio.fecha >= desde) temporadas.add(d.ultimoEpisodio.temporada);
        const episodios = (await Promise.all([...temporadas].map((t) => getTemporada(s.tmdb_id, t)))).flat();
        return episodios
          .filter((e) => e.fecha && e.fecha >= desde && e.fecha <= hasta)
          .map((e) => ({
            fecha: e.fecha as string,
            estreno: {
              tvId: s.tmdb_id,
              titulo: s.titulo,
              tituloOriginal: s.titulo_original,
              poster: s.poster,
              temporada: e.temporada,
              episodio: e.episodio,
              nombre: e.nombre,
              visto: vistos.has(`${s.tmdb_id}-${e.temporada}-${e.episodio}`),
            },
          }));
      } catch {
        return [];
      }
    })
  );

  const dias = new Map<string, EstrenoSemana[]>();
  for (const { fecha, estreno } of porSerie.flat()) {
    if (!dias.has(fecha)) dias.set(fecha, []);
    dias.get(fecha)!.push(estreno);
  }
  return [...dias.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([fecha, estrenos]) => ({
      fecha,
      estrenos: estrenos.sort((a, b) => a.titulo.localeCompare(b.titulo) || a.episodio - b.episodio),
    }));
}

/** Capítulos de lo que estoy viendo que salen hoy y todavía no vi (para el puntito de Mi lista). */
export async function capitulosDeHoy(): Promise<number> {
  const h = hoy();
  const dias = await getSemana(true);
  return dias.find((d) => d.fecha === h)?.estrenos.filter((e) => !e.visto).length ?? 0;
}
