export type Media = "tv" | "movie";

export type Estado = "para_ver" | "viendo" | "vista" | "abandonada";

export const ESTADOS: Estado[] = ["viendo", "para_ver", "vista", "abandonada"];

export const ESTADO_LABEL: Record<Estado, string> = {
  para_ver: "Para ver",
  viendo: "Viendo",
  vista: "Vista",
  abandonada: "Abandonada",
};

export function esEstado(v: unknown): v is Estado {
  return typeof v === "string" && (ESTADOS as string[]).includes(v);
}

export function esMedia(v: unknown): v is Media {
  return v === "tv" || v === "movie";
}

/** Lo mínimo para mostrar una tarjeta de póster. */
export interface TituloResumen {
  media: Media;
  id: number;
  titulo: string;
  tituloOriginal: string;
  /** YYYY-MM-DD (estreno o primera emisión). Puede venir vacío. */
  fecha: string;
  poster: string | null;
  /** Imagen horizontal (backdrop), para las tarjetas anchas. */
  fondo?: string | null;
  puntaje: number | null;
  /** Estado en mi lista, si lo agregué. */
  estado?: Estado | null;
  /** Por qué tiene buena pinta (con "Solo las que prometen"). */
  motivo?: string | null;
  /** Actor o actriz que sigo y que actúa en el título. */
  actor?: string | null;
}

export interface ActorSeguido {
  id: number;
  nombre: string;
  foto: string | null;
}

export interface Persona {
  id: number;
  nombre: string;
  personaje: string;
  foto: string | null;
}

export interface Proveedor {
  id: number;
  nombre: string;
  logo: string | null;
}

export interface Temporada {
  numero: number;
  nombre: string;
  episodios: number;
  fecha: string | null;
}

export interface EpisodioRef {
  temporada: number;
  episodio: number;
  fecha: string | null;
  nombre?: string;
}

export interface Detalle {
  media: Media;
  id: number;
  titulo: string;
  tituloOriginal: string;
  sinopsis: string;
  /** true si no había sinopsis en español y se usó la de inglés. */
  sinopsisEnIngles: boolean;
  poster: string | null;
  fondo: string | null;
  generos: string[];
  puntaje: number | null;
  votos: number;
  /** Minutos: duración de la peli, o duración típica de un capítulo. */
  duracion: number | null;
  estreno: string | null;
  ultimaEmision: string | null;
  estadoProduccion: string | null;
  cadenas: string[];
  temporadas: Temporada[];
  /** Temporadas anunciadas que todavía no tienen capítulos en TMDB. */
  temporadasAnunciadas: Temporada[];
  totalEpisodios: number | null;
  ultimoEpisodio: EpisodioRef | null;
  proximoEpisodio: EpisodioRef | null;
  reparto: Persona[];
  dondeVer: {
    suscripcion: Proveedor[];
    alquiler: Proveedor[];
    compra: Proveedor[];
    link: string | null;
  };
  /** Títulos coreanos recomendados o similares según TMDB. */
  similares: TituloResumen[];
}

export interface Credito extends TituloResumen {
  personaje: string;
}

export interface PersonaDetalle {
  id: number;
  nombre: string;
  /** Nombre en hangul, si TMDB lo tiene entre sus otros nombres. */
  nombreKo: string | null;
  foto: string | null;
  biografia: string;
  biografiaEnIngles: boolean;
  nacimiento: string | null;
  lugar: string | null;
  creditos: Credito[];
}

export interface Episodio {
  temporada: number;
  episodio: number;
  nombre: string;
  fecha: string | null;
  duracion: number | null;
  /** Sinopsis del capítulo (en español si TMDB la tiene). */
  resumen: string;
  resumenEnIngles: boolean;
}
