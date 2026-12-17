import type { Media } from "./types";

/** Cómo ordenar Mi lista ("" = lo más reciente primero). */
export const ORDENES = [
  { valor: "az", label: "A–Z" },
  { valor: "nota", label: "Mi nota" },
  { valor: "tmdb", label: "Puntaje TMDB" },
  { valor: "estreno", label: "Más nuevos" },
  { valor: "agregado", label: "Los que agregué primero" },
] as const;

export type Orden = "" | (typeof ORDENES)[number]["valor"];

export interface FiltrosLista {
  orden: Orden;
  tipo: "" | Media;
  genero: string;
}

export function leerFiltrosLista(sp: Record<string, string | undefined>): FiltrosLista {
  const orden = ORDENES.some((o) => o.valor === sp.orden) ? (sp.orden as Orden) : "";
  const tipo = sp.tipo === "tv" || sp.tipo === "movie" ? sp.tipo : "";
  return { orden, tipo, genero: sp.genero?.slice(0, 60) ?? "" };
}
