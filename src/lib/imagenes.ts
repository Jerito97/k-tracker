/**
 * Tamaños de imagen de TMDB. Las URLs guardadas pueden venir en cualquier
 * tamaño (w500, w780…): acá se cambian por el que alcanza para cada lugar, así
 * el iPhone no baja pósters más grandes de lo que muestra.
 *
 * - w92: miniaturas (Esta semana, listas)
 * - w185: mosaicos chicos y fotos de perfil
 * - w342: pósters de grillas y carruseles
 */
export type TamanoTmdb = "w92" | "w185" | "w342" | "w500" | "w780";

export function tamano(url: string | null | undefined, t: TamanoTmdb): string | null {
  if (!url) return null;
  return url.replace(/(image\.tmdb\.org\/t\/p\/)(w\d+|h\d+|original)\//, `$1${t}/`);
}
