import "server-only";
import type {
  Credito,
  Detalle,
  PersonaDetalle,
  Episodio,
  EpisodioRef,
  Media,
  Persona,
  Proveedor,
  TituloResumen,
} from "./types";
import { hoy, sumarDias } from "./fechas";
import type { Capitulos, EstadoFiltros } from "./filtros";

/**
 * Cliente de TMDB. Solo corre en el servidor: la key nunca llega al navegador.
 * Todo se pide en inglés (títulos principales en inglés) y la sinopsis se toma
 * de la traducción al español cuando existe.
 */

const API = process.env.TMDB_API_BASE || "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p";
const PAIS = "KR";
const IDIOMA = "ko";

/**
 * Un título cuenta como coreano si está hablado en coreano y, cuando TMDB
 * informa el país de origen (las películas a veces no lo traen), es Corea.
 */
function esCoreano(r: { original_language?: string; origin_country?: string[] }): boolean {
  if (r.original_language !== IDIOMA) return false;
  return !r.origin_country?.length || r.origin_country.includes(PAIS);
}
const REGION = "AR";

export const img = {
  poster: (p: string | null | undefined, size = "w500") => (p ? `${IMG}/${size}${p}` : null),
  fondo: (p: string | null | undefined) => (p ? `${IMG}/w1280${p}` : null),
  perfil: (p: string | null | undefined) => (p ? `${IMG}/w185${p}` : null),
  logo: (p: string | null | undefined) => (p ? `${IMG}/w92${p}` : null),
};

const HORA = 3600;
const DIA = 86400;
/** Mínimo de votos en TMDB para entrar en "Imprescindibles". */
const VOTOS_IMPRESCINDIBLE_TV = 200;
const VOTOS_IMPRESCINDIBLE_PELI = 300;


export class TmdbError extends Error {}

async function tmdb<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
  revalidate = HORA
): Promise<T> {
  const key = process.env.TMDB_API_KEY;
  if (!key) throw new TmdbError("Falta la variable de entorno TMDB_API_KEY.");

  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }
  // Acepta tanto la "API Key" (v3) como el "Read Access Token" (v4).
  const headers: Record<string, string> = { accept: "application/json" };
  if (key.startsWith("eyJ")) headers.authorization = `Bearer ${key}`;
  else url.searchParams.set("api_key", key);

  const res = await fetch(url, { headers, next: { revalidate } });
  if (!res.ok) {
    throw new TmdbError(`TMDB respondió ${res.status} en ${path}`);
  }
  return (await res.json()) as T;
}

/* ---------------------------------------------------------------- géneros */

interface GeneroRaw {
  id: number;
  name: string;
}

export interface Genero {
  nombre: string;
  tv: number[];
  movie: number[];
}

/** Géneros de TV y cine que TMDB tiene separados, unificados para un solo filtro. */
const GRUPOS: Genero[] = [
  { nombre: "Acción y aventura", tv: [10759], movie: [28, 12] },
  { nombre: "Ciencia ficción y fantasía", tv: [10765], movie: [878, 14] },
  { nombre: "Bélica y política", tv: [10768], movie: [10752] },
];
const OCULTOS = new Set([10763, 10764, 10766, 10767, 10770]); // noticias, reality, telenovela, talk, TV movie

let generosEs: Promise<{ tv: GeneroRaw[]; movie: GeneroRaw[] }> | null = null;

function generosCrudos() {
  if (!generosEs) {
    generosEs = Promise.all([
      tmdb<{ genres: GeneroRaw[] }>("/genre/tv/list", { language: "es-ES" }, DIA),
      tmdb<{ genres: GeneroRaw[] }>("/genre/movie/list", { language: "es-ES" }, DIA),
    ])
      .then(([tv, movie]) => ({ tv: tv.genres, movie: movie.genres }))
      .catch((e) => {
        generosEs = null;
        throw e;
      });
  }
  return generosEs;
}

function capitalizar(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export async function getGeneros(): Promise<Genero[]> {
  const { tv, movie } = await generosCrudos();
  const agrupados = new Set(GRUPOS.flatMap((g) => [...g.tv.map((i) => `tv${i}`), ...g.movie.map((i) => `m${i}`)]));
  const porNombre = new Map<string, Genero>();
  for (const g of tv) {
    if (OCULTOS.has(g.id) || agrupados.has(`tv${g.id}`)) continue;
    const nombre = capitalizar(g.name);
    porNombre.set(nombre.toLowerCase(), { nombre, tv: [g.id], movie: [] });
  }
  for (const g of movie) {
    if (OCULTOS.has(g.id) || agrupados.has(`m${g.id}`)) continue;
    const nombre = capitalizar(g.name);
    const ya = porNombre.get(nombre.toLowerCase());
    if (ya) ya.movie.push(g.id);
    else porNombre.set(nombre.toLowerCase(), { nombre, tv: [], movie: [g.id] });
  }
  return [...GRUPOS, ...porNombre.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

async function nombreGenero(media: Media, id: number, fallback: string): Promise<string> {
  try {
    const crudos = await generosCrudos();
    const g = crudos[media].find((x) => x.id === id);
    return g ? capitalizar(g.name) : fallback;
  } catch {
    return fallback;
  }
}

/* ------------------------------------------------------------ plataformas */

export async function getProveedores(): Promise<Proveedor[]> {
  type Raw = { provider_id: number; provider_name: string; logo_path: string | null; display_priorities?: Record<string, number> };
  const [tv, movie] = await Promise.all([
    tmdb<{ results: Raw[] }>("/watch/providers/tv", { watch_region: REGION, language: "es-ES" }, DIA),
    tmdb<{ results: Raw[] }>("/watch/providers/movie", { watch_region: REGION, language: "es-ES" }, DIA),
  ]);
  const vistos = new Map<number, Raw>();
  for (const p of [...tv.results, ...movie.results]) if (!vistos.has(p.provider_id)) vistos.set(p.provider_id, p);
  return [...vistos.values()]
    .sort((a, b) => (a.display_priorities?.[REGION] ?? 999) - (b.display_priorities?.[REGION] ?? 999))
    .slice(0, 20)
    .map((p) => ({ id: p.provider_id, nombre: p.provider_name, logo: img.logo(p.logo_path) }));
}

/* ---------------------------------------------------------------- explorar */

type Filtros = Omit<EstadoFiltros, "ocultarVistas">;

interface ResultadoRaw {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  vote_average: number;
  vote_count: number;
  popularity: number;
  original_language?: string;
  origin_country?: string[];
}

interface ConOrden extends TituloResumen {
  popularidad: number;
  votos: number;
}

function aResumen(r: ResultadoRaw, media: Media): ConOrden {
  return {
    media,
    id: r.id,
    titulo: (media === "tv" ? r.name : r.title) || r.original_name || r.original_title || "",
    tituloOriginal: (media === "tv" ? r.original_name : r.original_title) || "",
    fecha: (media === "tv" ? r.first_air_date : r.release_date) || "",
    poster: img.poster(r.poster_path, "w342"),
    fondo: img.poster(r.backdrop_path, "w780"),
    puntaje: r.vote_count > 0 ? Math.round(r.vote_average * 10) / 10 : null,
    popularidad: r.popularity,
    votos: r.vote_count,
  };
}

function rangoCapitulos(c: Capitulos): [number, number] {
  if (c === "cortas") return [1, 12];
  if (c === "medias") return [13, 20];
  return [21, 10_000];
}

async function discover(media: Media, f: Filtros, genero: Genero | null, page: number) {
  const tv = media === "tv";
  const fechaGte = tv ? "first_air_date.gte" : "primary_release_date.gte";
  const fechaLte = tv ? "first_air_date.lte" : "primary_release_date.lte";
  const sortFecha = tv ? "first_air_date" : "primary_release_date";
  const h = hoy();

  const params: Record<string, string | number | undefined> = {
    language: "en-US",
    include_adult: "false",
    // País Y idioma: hay producciones hechas en Corea pero habladas en inglés
    // (por ejemplo, la animada "The King of Kings") que no son lo que busco.
    with_origin_country: PAIS,
    with_original_language: IDIOMA,
    page,
  };

  if (f.modo === "estrenos") {
    params[fechaLte] = h;
    params.sort_by = `${sortFecha}.desc`;
  } else if (f.modo === "proximamente") {
    params[fechaGte] = sumarDias(h, 1);
    params.sort_by = `${sortFecha}.asc`;
  } else if (f.modo === "imprescindibles") {
    // Los mejor puntuados, pero con suficientes votos para que no se cuelen
    // títulos desconocidos con un 10 de tres personas.
    params[fechaLte] = h;
    params.sort_by = "vote_average.desc";
    params["vote_count.gte"] = tv ? VOTOS_IMPRESCINDIBLE_TV : VOTOS_IMPRESCINDIBLE_PELI;
  } else if (tv) {
    // Series con capítulos emitidos alrededor de hoy.
    params["air_date.gte"] = sumarDias(h, -10);
    params["air_date.lte"] = sumarDias(h, 10);
    params.sort_by = "popularity.desc";
  } else {
    // Para pelis, "en emisión" = estrenadas en las últimas semanas.
    params[fechaGte] = sumarDias(h, -45);
    params[fechaLte] = h;
    params.sort_by = "popularity.desc";
  }

  if (!tv) params["with_runtime.gte"] = 40; // deja afuera cortos
  if (genero) params.with_genres = genero[media].join("|");
  if (f.anio) params[tv ? "first_air_date_year" : "primary_release_year"] = f.anio;
  if (f.proveedor) {
    params.with_watch_providers = f.proveedor;
    params.watch_region = REGION;
  }
  if (f.puntajeMin) {
    params["vote_average.gte"] = f.puntajeMin;
    params["vote_count.gte"] = Math.max(10, Number(params["vote_count.gte"] ?? 0));
  }

  const data = await tmdb<{ results: ResultadoRaw[]; total_pages: number }>(
    `/discover/${media}`,
    params,
    f.modo === "estrenos" ? 1800 : f.modo === "imprescindibles" ? DIA : HORA
  );
  return {
    items: data.results.map((r) => aResumen(r, media)),
    hayMas: page < Math.min(data.total_pages, 500),
  };
}

async function totalEpisodios(id: number): Promise<number | null> {
  try {
    const d = await tmdb<{ number_of_episodes?: number }>(`/tv/${id}`, { language: "en-US" }, DIA);
    return d.number_of_episodes ?? null;
  } catch {
    return null;
  }
}

async function explorarPagina(f: Filtros, medias: Media[], genero: Genero | null, page: number, seguidos: Set<number>) {
  const partes = await Promise.all(medias.map((m) => discover(m, f, genero, page)));
  let items = partes.flatMap((p) => p.items).filter((i) => i.poster);

  if (f.modo === "estrenos") items.sort((a, b) => b.fecha.localeCompare(a.fecha));
  else if (f.modo === "proximamente") items.sort((a, b) => a.fecha.localeCompare(b.fecha));
  else if (f.modo === "imprescindibles") items.sort((a, b) => (b.puntaje ?? 0) - (a.puntaje ?? 0));
  else items.sort((a, b) => b.popularidad - a.popularidad);

  if (f.capitulos) {
    const [min, max] = rangoCapitulos(f.capitulos);
    const totales = await Promise.all(items.map((i) => totalEpisodios(i.id)));
    items = items.filter((_, idx) => {
      const n = totales[idx];
      return n != null && n >= min && n <= max;
    });
  }
  if (f.prometen) {
    const motivos = await enLotes(items, 6, (i) => motivoPromete(i, seguidos).catch(() => null));
    items = items.flatMap((i, idx) => (motivos[idx] ? [{ ...i, motivo: motivos[idx] }] : []));
  }
  return { items, hayMas: partes.some((p) => p.hayMas) };
}

/**
 * Una "página" de Explorar. Si un filtro que se aplica después (capítulos, prometen) deja
 * pocos resultados, sigue pidiendo hasta 3 páginas de TMDB.
 * Devuelve la última página de TMDB usada, para pedir la siguiente.
 */
export async function explorar(f: Filtros, desde: number, seguidos: Set<number> = new Set()) {
  const generos = f.genero ? await getGeneros() : [];
  const genero = f.genero ? generos.find((g) => g.nombre === f.genero) ?? null : null;

  // El filtro de capítulos solo tiene sentido en series.
  let medias: Media[] = f.tipo === "todo" ? ["tv", "movie"] : [f.tipo];
  if (f.capitulos) medias = medias.filter((m) => m === "tv");
  if (genero) medias = medias.filter((m) => genero[m].length > 0);
  if (medias.length === 0) return { items: [] as TituloResumen[], hayMas: false, page: desde };

  const items: ConOrden[] = [];
  let page = desde;
  let hayMas = true;
  const limite = f.capitulos || f.prometen ? desde + 2 : desde;
  for (; page <= limite; page++) {
    const r = await explorarPagina(f, medias, genero, page, seguidos);
    items.push(...r.items);
    hayMas = r.hayMas;
    if (!hayMas || items.length >= 10) break;
  }

  return {
    items: items.map(({ popularidad: _p, fondo: _f, votos: _v, ...rest }) => rest as TituloResumen),
    hayMas,
    page: Math.min(page, limite),
  };
}

/** Se queda con los títulos coreanos con póster, sin repetir. */
function coreanos(lista: ResultadoRaw[], mediaPorDefecto: Media): TituloResumen[] {
  const vistos = new Set<string>();
  const out: TituloResumen[] = [];
  for (const r of lista) {
    const media = (r.media_type === "tv" || r.media_type === "movie" ? r.media_type : mediaPorDefecto) as Media;
    const esKr = esCoreano(r);
    const k = `${media}:${r.id}`;
    if (!esKr || !r.poster_path || vistos.has(k)) continue;
    vistos.add(k);
    const { popularidad: _p, ...resto } = aResumen(r, media);
    out.push(resto);
  }
  return out;
}

export async function buscar(query: string): Promise<TituloResumen[]> {
  const data = await tmdb<{ results: ResultadoRaw[] }>(
    "/search/multi",
    { query, language: "en-US", include_adult: "false" },
    HORA
  );
  return data.results
    .filter((r) => r.media_type === "tv" || r.media_type === "movie")
    .filter(esCoreano)
    .map((r) => aResumen(r, r.media_type as Media))
    .map(({ popularidad: _p, fondo: _f, votos: _v, ...rest }) => rest);
}


/* ----------------------------------------------------- las que prometen */

// Mismos parámetros que getDetalle: así la ficha y "prometen" comparten la caché.
const PARAMS_DETALLE = {
  language: "en-US",
  append_to_response: "credits,translations,watch/providers,recommendations,similar",
};

/** Ya salió y arrancó bien. */
const NOTA_PROMETE = 7.5;
const VOTOS_PROMETE = 10;
/** Con estos votos la nota ya dice algo: si es floja, no la salva el elenco. */
const VOTOS_NOTA_FIRME = 30;
const NOTA_FLOJA = 7;
/** Obra anterior del guionista o director que cuenta como "éxito". */
const NOTA_OBRA_PREVIA = 7.8;
const VOTOS_OBRA_PREVIA = 100;
/** Popularidad en TMDB desde la que alguien del elenco cuenta como figura. */
const POPULARIDAD_FIGURA = 15;
/** Popularidad del título desde la que hay "mucha expectativa". */
const POPULARIDAD_TITULO = 15;
const CANALES_FUERTES = ["Netflix", "tvN", "JTBC", "Disney+", "Coupang Play"];

async function enLotes<T, R>(items: T[], tamano: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += tamano) out.push(...(await Promise.all(items.slice(i, i + tamano).map(fn))));
  return out;
}

/** La obra coreana mejor recibida en la que la persona escribió o dirigió (sin contar la actual). */
async function obraPrevia(personaId: number, sinContar: number): Promise<string | null> {
  const d = await tmdb<{ crew?: (ResultadoRaw & { job?: string })[] }>(
    `/person/${personaId}/combined_credits`,
    { language: "en-US" },
    DIA
  );
  const exitos = (d.crew ?? [])
    .filter(
      (c) =>
        c.id !== sinContar &&
        esCoreano(c) &&
        /^(Writer|Screenplay|Director|Creator|Original Story|Story)$/.test(c.job ?? "") &&
        c.vote_count >= VOTOS_OBRA_PREVIA &&
        c.vote_average >= NOTA_OBRA_PREVIA
    )
    .sort((a, b) => b.vote_count - a.vote_count);
  const e = exitos[0];
  return e ? e.name || e.title || null : null;
}

/**
 * Por qué un título tiene buena pinta, o null si no hay motivos.
 * Si ya tiene muchos votos y nota floja, no promete. Si no, alcanza con uno fuerte (buena nota, alguien que sigo, guion o dirección con
 * un éxito previo); si no, hacen falta dos de los otros (figura del elenco,
 * canal fuerte, mucha expectativa).
 */
async function motivoPromete(t: ConOrden, seguidos: Set<number>): Promise<string | null> {
  if (t.puntaje != null && t.votos >= VOTOS_PROMETE && t.puntaje >= NOTA_PROMETE) {
    return `Arrancó con ★ ${t.puntaje.toLocaleString("es-AR", { minimumFractionDigits: 1 })}`;
  }
  if (t.puntaje != null && t.votos >= VOTOS_NOTA_FIRME && t.puntaje < NOTA_FLOJA) return null;

  const d = await tmdb<DetalleRaw>(`/${t.media}/${t.id}`, PARAMS_DETALLE, HORA * 3);
  const elenco = [...(d.credits?.cast ?? [])].sort((a, b) => a.order - b.order);

  const seguido = elenco.slice(0, 8).find((c) => seguidos.has(c.id));
  if (seguido) return `Con ${seguido.name}, que seguís`;

  // Guion primero (en los k-dramas pesa más), después dirección.
  const crew = d.credits?.crew ?? [];
  const guion = [
    ...(d.created_by ?? []),
    ...crew.filter((c) => /^(Writer|Screenplay)$/.test(c.job)),
  ];
  const direccion = crew.filter((c) => c.job === "Director");
  const candidatos = [
    ...guion.slice(0, 1).map((p) => ({ p, verbo: "Escrita" })),
    ...direccion.slice(0, 1).map((p) => ({ p, verbo: "Dirigida" })),
  ];
  for (const { p, verbo } of candidatos) {
    const obra = await obraPrevia(p.id, t.id).catch(() => null);
    if (obra) return `${verbo} por quien hizo ${obra}`;
  }

  const medios: string[] = [];
  const figura = elenco.slice(0, 3).find((c) => (c.popularity ?? 0) >= POPULARIDAD_FIGURA);
  if (figura) medios.push(`Con ${figura.name}`);
  const canal = d.networks?.find((n) => CANALES_FUERTES.includes(n.name))?.name;
  if (canal) medios.push(`De ${canal}`);
  if ((d.popularity ?? t.popularidad) >= POPULARIDAD_TITULO) medios.push("Mucha expectativa");
  return medios.length >= 2 ? medios.slice(0, 2).join(" · ") : null;
}

/* ------------------------------------------------------------------- ficha */

interface DetalleRaw {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  genres: GeneroRaw[];
  vote_average: number;
  vote_count: number;
  runtime?: number;
  episode_run_time?: number[];
  release_date?: string;
  first_air_date?: string;
  last_air_date?: string;
  status?: string;
  networks?: { name: string }[];
  number_of_episodes?: number;
  seasons?: { season_number: number; name: string; episode_count: number; air_date: string | null }[];
  last_episode_to_air?: EpisodioRaw | null;
  next_episode_to_air?: EpisodioRaw | null;
  credits?: {
    cast: { id: number; name: string; character: string; profile_path: string | null; order: number; popularity?: number }[];
    crew?: { id: number; name: string; job: string }[];
  };
  created_by?: { id: number; name: string }[];
  popularity?: number;
  translations?: {
    translations: { iso_639_1: string; iso_3166_1: string; data: { overview?: string } }[];
  };
  recommendations?: { results: ResultadoRaw[] };
  similar?: { results: ResultadoRaw[] };
  "watch/providers"?: {
    results: Record<
      string,
      {
        link?: string;
        flatrate?: ProveedorRaw[];
        rent?: ProveedorRaw[];
        buy?: ProveedorRaw[];
      }
    >;
  };
}

interface EpisodioRaw {
  season_number: number;
  episode_number: number;
  air_date: string | null;
  name?: string;
  runtime?: number | null;
  overview?: string;
}

interface ProveedorRaw {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
}

const ESTADO_PRODUCCION: Record<string, string> = {
  "Returning Series": "En emisión",
  Ended: "Finalizada",
  Canceled: "Cancelada",
  "In Production": "En producción",
  Planned: "Anunciada",
  Pilot: "Piloto",
  Released: "Estrenada",
  "Post Production": "Posproducción",
  Rumored: "Rumoreada",
};

function sinopsisEnEspanol(d: DetalleRaw): string {
  const tr = d.translations?.translations ?? [];
  const es = (pais: string | null) =>
    tr.find((t) => t.iso_639_1 === "es" && (pais === null || t.iso_3166_1 === pais))?.data.overview?.trim();
  return es("MX") || es("AR") || es("ES") || es(null) || "";
}

function aEpisodioRef(e: EpisodioRaw | null | undefined): EpisodioRef | null {
  if (!e) return null;
  return { temporada: e.season_number, episodio: e.episode_number, fecha: e.air_date, nombre: e.name };
}

function aProveedores(list: ProveedorRaw[] | undefined): Proveedor[] {
  return (list ?? []).map((p) => ({ id: p.provider_id, nombre: p.provider_name, logo: img.logo(p.logo_path) }));
}

export async function getDetalle(media: Media, id: number): Promise<Detalle> {
  const d = await tmdb<DetalleRaw>(
    `/${media}/${id}`,
    PARAMS_DETALLE,
    HORA * 3
  );
  const tv = media === "tv";
  const es = sinopsisEnEspanol(d);
  const generos = await Promise.all(d.genres.map((g) => nombreGenero(media, g.id, g.name)));
  const ar = d["watch/providers"]?.results?.[REGION];

  const reparto: Persona[] = (d.credits?.cast ?? [])
    .sort((a, b) => a.order - b.order)
    .slice(0, 15)
    .map((c) => ({ id: c.id, nombre: c.name, personaje: c.character, foto: img.perfil(c.profile_path) }));

  return {
    media,
    id: d.id,
    titulo: (tv ? d.name : d.title) || "",
    tituloOriginal: (tv ? d.original_name : d.original_title) || "",
    sinopsis: es || d.overview || "",
    sinopsisEnIngles: !es && !!d.overview,
    poster: img.poster(d.poster_path, "w780"),
    fondo: img.fondo(d.backdrop_path),
    generos,
    puntaje: d.vote_count > 0 ? Math.round(d.vote_average * 10) / 10 : null,
    votos: d.vote_count,
    duracion: tv ? d.episode_run_time?.[0] ?? d.last_episode_to_air?.runtime ?? null : d.runtime || null,
    estreno: (tv ? d.first_air_date : d.release_date) || null,
    ultimaEmision: tv ? d.last_air_date || null : null,
    estadoProduccion: d.status ? ESTADO_PRODUCCION[d.status] ?? d.status : null,
    cadenas: (d.networks ?? []).map((n) => n.name),
    temporadas: (d.seasons ?? [])
      .filter((s) => s.season_number > 0 && s.episode_count > 0)
      .map((s) => ({ numero: s.season_number, nombre: s.name, episodios: s.episode_count, fecha: s.air_date })),
    // Temporadas que TMDB ya lista pero todavía sin capítulos cargados (anunciadas).
    temporadasAnunciadas: (d.seasons ?? [])
      .filter((s) => s.season_number > 0 && s.episode_count === 0)
      .map((s) => ({ numero: s.season_number, nombre: s.name, episodios: 0, fecha: s.air_date })),
    totalEpisodios: tv ? d.number_of_episodes ?? null : null,
    ultimoEpisodio: aEpisodioRef(d.last_episode_to_air),
    proximoEpisodio: aEpisodioRef(d.next_episode_to_air),
    reparto,
    similares: coreanos([...(d.recommendations?.results ?? []), ...(d.similar?.results ?? [])], media)
      .filter((t) => !(t.media === media && t.id === d.id))
      .slice(0, 12),
    dondeVer: {
      suscripcion: aProveedores(ar?.flatrate),
      alquiler: aProveedores(ar?.rent),
      compra: aProveedores(ar?.buy),
      link: ar?.link ?? null,
    },
  };
}

export async function getTemporada(tvId: number, numero: number): Promise<Episodio[]> {
  const ruta = `/tv/${tvId}/season/${numero}`;
  // Nombres en inglés (como el resto de la app) y sinopsis en español si existe.
  const [data, es] = await Promise.all([
    tmdb<{ episodes: EpisodioRaw[] }>(ruta, { language: "en-US" }, HORA * 3),
    tmdb<{ episodes: EpisodioRaw[] }>(ruta, { language: "es-MX" }, HORA * 3).catch(() => null),
  ]);
  const resumenEs = new Map((es?.episodes ?? []).map((e) => [e.episode_number, e.overview?.trim() ?? ""]));
  return data.episodes.map((e) => {
    const enEspanol = resumenEs.get(e.episode_number) || "";
    return {
      temporada: e.season_number,
      episodio: e.episode_number,
      nombre: e.name || `Capítulo ${e.episode_number}`,
      fecha: e.air_date,
      duracion: e.runtime ?? null,
      resumen: enEspanol || e.overview?.trim() || "",
      resumenEnIngles: !enEspanol && !!e.overview?.trim(),
    };
  });
}

/** Todas las temporadas regulares de una serie (sin especiales). */
export async function getTodosLosEpisodios(detalle: Detalle): Promise<Episodio[]> {
  const temporadas = await Promise.all(
    detalle.temporadas.slice(0, 20).map((t) => getTemporada(detalle.id, t.numero).catch(() => [] as Episodio[]))
  );
  return temporadas.flat();
}

/** Cuántos capítulos ya se emitieron, según el último episodio emitido. */
export function capitulosEmitidos(detalle: Detalle): number {
  const u = detalle.ultimoEpisodio;
  if (!u) return 0;
  const anteriores = detalle.temporadas
    .filter((t) => t.numero < u.temporada)
    .reduce((acc, t) => acc + t.episodios, 0);
  return anteriores + u.episodio;
}

/* ----------------------------------------------------------------- persona */

interface PersonaRaw {
  id: number;
  name: string;
  also_known_as?: string[];
  biography?: string;
  birthday?: string | null;
  place_of_birth?: string | null;
  profile_path: string | null;
  translations?: { translations: { iso_639_1: string; iso_3166_1: string; data: { biography?: string } }[] };
  combined_credits?: { cast: (ResultadoRaw & { character?: string })[] };
}

export async function getPersona(id: number): Promise<PersonaDetalle> {
  const p = await tmdb<PersonaRaw>(
    `/person/${id}`,
    { language: "en-US", append_to_response: "combined_credits,translations" },
    DIA
  );
  const tr = p.translations?.translations ?? [];
  const es = (pais: string | null) =>
    tr.find((t) => t.iso_639_1 === "es" && (pais === null || t.iso_3166_1 === pais))?.data.biography?.trim();
  const bioEs = es("MX") || es("AR") || es("ES") || es(null) || "";

  // Solo títulos coreanos, sin repetir (una serie puede venir una vez por temporada).
  const vistos = new Set<string>();
  const creditos: Credito[] = [];
  for (const c of p.combined_credits?.cast ?? []) {
    if (c.media_type !== "tv" && c.media_type !== "movie") continue;
    const media = c.media_type as Media;
    const esKr = esCoreano(c);
    const k = `${media}:${c.id}`;
    if (!esKr || vistos.has(k)) continue;
    vistos.add(k);
    const { popularidad: _p, ...resto } = aResumen(c, media);
    creditos.push({ ...resto, personaje: c.character || "" });
  }
  creditos.sort((a, b) => (b.fecha || "0").localeCompare(a.fecha || "0"));

  return {
    id: p.id,
    nombre: p.name,
    nombreKo: p.also_known_as?.find((n) => /[\uac00-\ud7af]/.test(n)) ?? null,
    foto: img.poster(p.profile_path, "w500"),
    biografia: bioEs || p.biography?.trim() || "",
    biografiaEnIngles: !bioEs && !!p.biography?.trim(),
    nacimiento: p.birthday ?? null,
    lugar: p.place_of_birth ?? null,
    creditos,
  };
}
