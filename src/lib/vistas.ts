import "server-only";
import { mio } from "./mio";
import type { Media } from "./types";

const TZ = "America/Argentina/Buenos_Aires";

export interface Vista {
  media: Media;
  id: number;
  titulo: string;
  ko: string | null;
  poster: string | null;
  fecha: string | null;
  nota: number | null;
  tmdb: number | null;
  generos: string[];
  reparto: { id: number; nombre: string; foto: string | null }[] | null;
  /** YYYY-MM-DD en que la terminé. */
  dia: string;
  capitulos: number;
  minutos: number;
}

/** Lo que terminé, de lo más reciente a lo más viejo, con lo que hace falta para contarlo. Sin año, todo. */
export async function getVistas(anio?: number): Promise<Vista[]> {
  const { sql, mis } = await mio();
  return sql<Vista[]>`
    select t.media, t.tmdb_id as id, t.titulo, t.titulo_original as ko, t.poster, t.fecha, t.nota, t.puntaje_tmdb as tmdb, t.generos, t.reparto,
      to_char(t.terminado_en at time zone ${TZ}, 'YYYY-MM-DD') as dia,
      case when t.media = 'tv' then coalesce(e.n, t.total_episodios, 0) else 0 end::int as capitulos,
      case when t.media = 'movie' then coalesce(t.duracion, 0)
        else coalesce(e.m, t.total_episodios * coalesce(t.duracion, 60), 0) end::int as minutos
    from ${mis.titulos("t")}
    left join (
      select e.tv_id, count(*) as n, sum(coalesce(e.duracion, t.duracion, 60)) as m
      from ${mis.episodios_vistos("e")} left join ${mis.titulos("t")} on t.media = 'tv' and t.tmdb_id = e.tv_id
      group by e.tv_id
    ) e on t.media = 'tv' and e.tv_id = t.tmdb_id
    where t.estado = 'vista' ${anio ? sql`and extract(year from t.terminado_en at time zone ${TZ}) = ${anio}` : sql``}
    order by t.terminado_en desc nulls last`;
}
