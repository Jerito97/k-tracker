import "server-only";
import postgres from "postgres";

/**
 * Conexión a Postgres (Neon en producción). Las tablas se crean solas la primera
 * vez que la app usa la base, así no hay que correr ningún script a mano.
 */

type Sql = ReturnType<typeof postgres>;

const g = globalThis as unknown as { __ilgiSql?: Sql; __ilgiListo?: Promise<void> | null };

function conexion(): Sql {
  if (g.__ilgiSql) return g.__ilgiSql;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) {
    throw new Error("Falta la variable de entorno DATABASE_URL (conectá Neon desde Vercel → Storage).");
  }
  g.__ilgiSql = postgres(url, {
    max: 3,
    idle_timeout: 20,
    prepare: false, // compatible con el pooler de Neon
    onnotice: () => {},
  });
  return g.__ilgiSql;
}

const MIGRACIONES = [
  `create table if not exists titulos (
    media text not null check (media in ('tv', 'movie')),
    tmdb_id integer not null,
    estado text not null check (estado in ('para_ver', 'viendo', 'vista', 'abandonada')),
    nota smallint check (nota between 1 and 10),
    resena text,
    titulo text not null,
    titulo_original text,
    poster text,
    fecha text,
    generos text[] not null default '{}',
    duracion integer,
    total_episodios integer,
    puntaje_tmdb real,
    agregado_en timestamptz not null default now(),
    actualizado_en timestamptz not null default now(),
    terminado_en timestamptz,
    primary key (media, tmdb_id)
  )`,
  `create table if not exists episodios_vistos (
    tv_id integer not null,
    temporada integer not null,
    episodio integer not null,
    duracion integer,
    visto_en timestamptz not null default now(),
    primary key (tv_id, temporada, episodio)
  )`,
  // Reparto principal de cada título, para "actores más vistos".
  `alter table titulos add column if not exists reparto jsonb`,
];

export async function db(): Promise<Sql> {
  const sql = conexion();
  if (!g.__ilgiListo) {
    g.__ilgiListo = (async () => {
      for (const m of MIGRACIONES) await sql.unsafe(m);
    })().catch((e) => {
      g.__ilgiListo = null;
      throw e;
    });
  }
  await g.__ilgiListo;
  return sql;
}
