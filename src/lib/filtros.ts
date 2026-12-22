/** Filtros de Explorar ↔ query string. Se usa en el cliente y en el servidor. */

export type Modo = "estrenos" | "emision" | "proximamente" | "imprescindibles";
export type Tipo = "todo" | "tv" | "movie";
export type Capitulos = "cortas" | "medias" | "largas";

export interface EstadoFiltros {
  modo: Modo;
  tipo: Tipo;
  genero?: string;
  anio?: number;
  proveedor?: number;
  puntajeMin?: number;
  capitulos?: Capitulos;
  ocultarVistas?: boolean;
  /** Solo las que tienen buena pinta (buena nota, o equipo/elenco con buen historial). */
  prometen?: boolean;
}

export const FILTROS_INICIALES: EstadoFiltros = { modo: "estrenos", tipo: "todo" };

export const MODOS: { valor: Modo; label: string }[] = [
  { valor: "estrenos", label: "Estrenos" },
  { valor: "emision", label: "En emisión" },
  { valor: "proximamente", label: "Próximos" },
  { valor: "imprescindibles", label: "Imperdibles" },
];

export const TIPOS: { valor: Tipo; label: string }[] = [
  { valor: "todo", label: "Todo" },
  { valor: "tv", label: "Series" },
  { valor: "movie", label: "Películas" },
];

export const CAPITULOS: { valor: Capitulos; label: string }[] = [
  { valor: "cortas", label: "Hasta 12" },
  { valor: "medias", label: "13 a 20" },
  { valor: "largas", label: "Más de 20" },
];

export const PUNTAJES = [6, 7, 8];

function num(v: string | null): number | undefined {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function leerFiltros(p: URLSearchParams): EstadoFiltros {
  const modo = p.get("modo");
  const tipo = p.get("tipo");
  const cap = p.get("cap");
  return {
    modo: modo === "emision" || modo === "proximamente" || modo === "imprescindibles" ? modo : "estrenos",
    tipo: tipo === "tv" || tipo === "movie" ? tipo : "todo",
    genero: p.get("genero") || undefined,
    anio: num(p.get("anio")),
    proveedor: num(p.get("plataforma")),
    puntajeMin: num(p.get("puntaje")),
    capitulos: cap === "cortas" || cap === "medias" || cap === "largas" ? cap : undefined,
    ocultarVistas: p.get("ocultar") === "1",
    prometen: p.get("prometen") === "1" && modo !== "imprescindibles",
  };
}

export function escribirFiltros(f: EstadoFiltros): URLSearchParams {
  const p = new URLSearchParams();
  if (f.modo !== "estrenos") p.set("modo", f.modo);
  if (f.tipo !== "todo") p.set("tipo", f.tipo);
  if (f.genero) p.set("genero", f.genero);
  if (f.anio) p.set("anio", String(f.anio));
  if (f.proveedor) p.set("plataforma", String(f.proveedor));
  if (f.puntajeMin) p.set("puntaje", String(f.puntajeMin));
  if (f.capitulos) p.set("cap", f.capitulos);
  if (f.ocultarVistas) p.set("ocultar", "1");
  if (f.prometen && f.modo !== "imprescindibles") p.set("prometen", "1");
  return p;
}

/** Cuántos filtros "avanzados" (los de la hoja) están activos. */
export function filtrosActivos(f: EstadoFiltros): number {
  return [f.genero, f.anio, f.proveedor, f.puntajeMin, f.capitulos, f.ocultarVistas].filter(Boolean).length;
}
