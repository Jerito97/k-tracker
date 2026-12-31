import "server-only";
import { getCoincidencia, type Coincidencia } from "./amigos";
import { mio } from "./mio";
import type { Terminado, TituloPerfil } from "./perfil";
import { GENES, type Tipo } from "./genes";
import type { Media } from "./types";
import { getVistas } from "./vistas";

/* El resumen del año: lo que muestran las historias y el ticket para compartir. */

const TZ = "America/Argentina/Buenos_Aires";
/** Con menos que esto en el año no hay nada para contar. */
export const MINIMO_RESUMEN = 4;
/** Tantas en un mismo día no las vi ese día: es una carga de golpe. */
const CARGA_DE_GOLPE = 6;
/** Lo que tarda un ramyeon. */
const MINUTOS_RAMYEON = 4;

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

export type Puntuada = TituloPerfil & { nota: number; ko: string | null };

export interface ResumenAnual {
  anio: number;
  nombre: string;
  total: number;
  series: number;
  pelis: number;
  capitulos: number;
  horas: number;
  ramyeon: number;
  posters: string[];
  mes: { nombre: string; cantidad: number; posters: string[] } | null;
  generos: { nombre: string; cantidad: number }[];
  cara: { nombre: string; foto: string | null; titulos: string[] } | null;
  contramano: (TituloPerfil & { nota: number; tmdb: number }) | null;
  amistad: Coincidencia | null;
  tipo: Tipo;
  /** Las mejores, hasta cinco, por separado: una serie y una película no compiten. */
  series5: Puntuada[];
  pelis5: Puntuada[];
}

const EXIGENTE: Tipo = { ko: "냉정한 평론가", nombre: "Paladar exigente", frase: "Un 10 tuyo hay que ganárselo." };

/** Los días en que cargué muchas juntas: esa fecha no dice cuándo las vi. */
export function cargasDeGolpe(titulos: Pick<Terminado, "dia">[]): Map<string, number> {
  const porDia = new Map<string, number>();
  for (const { dia } of titulos) if (dia) porDia.set(dia, (porDia.get(dia) ?? 0) + 1);
  return new Map([...porDia].filter(([, n]) => n >= CARGA_DE_GOLPE));
}

const contar = (xs: string[]) =>
  [...xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);

export async function getResumenAnual(anio: number): Promise<ResumenAnual | null> {
  const { sql, yo } = await mio();
  const [[u], filas, amistad] = await Promise.all([
    sql<{ nombre: string }[]>`select nombre from usuarios where id = ${yo}`,
    getVistas(anio),
    getCoincidencia(anio).catch(() => null),
  ]);
  if (filas.length < MINIMO_RESUMEN) return null;

  const resumen = ({ media, id, titulo, poster }: TituloPerfil): TituloPerfil => ({ media, id, titulo, poster });
  const minutos = filas.reduce((n, f) => n + f.minutos, 0);
  const series = filas.filter((f) => f.media === "tv").length;
  const puntuadas = filas.filter((f): f is typeof f & { nota: number } => f.nota != null).sort((a, b) => b.nota - a.nota);
  const promedio = puntuadas.reduce((n, f) => n + f.nota, 0) / (puntuadas.length || 1);

  const golpes = cargasDeGolpe(filas);
  const conFecha = filas.filter((f) => !golpes.has(f.dia));
  const [mes, enMes] = contar(conFecha.map((f) => f.dia.slice(5, 7)))[0] ?? ["", 0];

  // "Drama" lo llevan casi todas: no dice nada.
  const generos = contar(filas.flatMap((f) => f.generos).filter((g) => g !== "Drama")).map(([nombre, cantidad]) => ({ nombre, cantidad }));

  const actores = new Map<number, { nombre: string; foto: string | null; titulos: string[] }>();
  for (const f of filas)
    for (const a of f.reparto ?? []) {
      const x = actores.get(a.id) ?? { nombre: a.nombre, foto: a.foto, titulos: [] };
      x.titulos.push(f.titulo);
      actores.set(a.id, x);
    }
  const cara = [...actores.values()]
    .filter((a) => a.titulos.length > 1)
    .sort((a, b) => b.titulos.length - a.titulos.length || Number(!!b.foto) - Number(!!a.foto))[0];

  const contramano = puntuadas
    .filter((f) => f.tmdb != null && f.tmdb > 0 && Math.abs(f.nota - f.tmdb) >= 1.5)
    .sort((a, b) => Math.abs(b.nota - b.tmdb!) - Math.abs(a.nota - a.tmdb!))[0];

  const mejores = (media: Media): Puntuada[] =>
    puntuadas
      .filter((f) => f.media === media)
      .slice(0, 5)
      .map((f) => ({ ...resumen(f), nota: f.nota, ko: /[\uac00-\ud7af]/.test(f.ko ?? "") ? f.ko : null }));

  const tipo =
    puntuadas.length >= 5 && promedio <= 6
      ? EXIGENTE
      : ((generos[0] && GENES.find((g) => g.si.test(generos[0].nombre))) || GENES[GENES.length - 1]).tipo;

  return {
    anio,
    nombre: u.nombre,
    total: filas.length,
    series,
    pelis: filas.length - series,
    capitulos: filas.reduce((n, f) => n + f.capitulos, 0),
    horas: Math.round(minutos / 60),
    ramyeon: Math.round(minutos / MINUTOS_RAMYEON),
    posters: [...new Set(filas.map((f) => f.poster).filter((x): x is string => !!x))].slice(0, 12),
    mes:
      enMes >= 2
        ? {
            nombre: MESES[Number(mes) - 1],
            cantidad: enMes,
            posters: conFecha.filter((f) => f.dia.slice(5, 7) === mes && f.poster).slice(0, 5).map((f) => f.poster!),
          }
        : null,
    generos: generos.slice(0, 5),
    cara: cara ?? null,
    contramano: contramano ? { ...resumen(contramano), nota: contramano.nota, tmdb: contramano.tmdb! } : null,
    amistad,
    tipo,
    series5: mejores("tv"),
    pelis5: mejores("movie"),
  };
}
