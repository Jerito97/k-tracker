import "server-only";
import { getParecidos, type Parecido } from "./amigos";
import { completarReparto } from "./biblioteca";
import { GENES, type Tipo } from "./genes";
import { mio } from "./mio";
import type { TituloPerfil } from "./perfil";
import type { Media } from "./types";
import { getVistas, type Vista } from "./vistas";

/*
 * Tu ADN: quién sos según todo lo que cargaste. No habla de fechas de visto: mucho
 * se cargó de golpe y no se sabe cuándo se vio.
 */

/** Con menos que esto no hay de qué sacar conclusiones. */
export const ADN_MIN = 20;
/** Para que se abra el de solo series o solo películas. */
export const ADN_PARTE_MIN = 5;

type ConNota = TituloPerfil & { nota: number };

export interface Adn {
  /** Null en el completo. */
  media: Media | null;
  nombre: string;
  total: number;
  series: number;
  pelis: number;
  capitulos: number;
  horas: number;
  /** Lo que más me gustó primero. */
  posters: string[];
  genes: { nombre: string; pct: number }[];
  tipo: Tipo;
  estrenos: { anio: number; cantidad: number; barras: { anio: number; n: number }[]; vieja: { titulo: string; anio: number } } | null;
  caras: { nombre: string; foto: string | null; titulos: string[] }[];
  larga: (TituloPerfil & { capitulos: number; minutos: number }) | null;
  notas: { promedio: number; barras: number[]; tmdb: number | null } | null;
  /** Las que tienen mi nota más alta, por separado. */
  intocables: { media: Media; nota: number; cantidad: number; titulos: ConNota[] }[];
  /** En las que más me alejo de TMDB, para arriba y para abajo. */
  amor: (ConNota & { tmdb: number }) | null;
  odio: (ConNota & { tmdb: number }) | null;
  gemelo: Parecido | null;
  opuesto: Parecido | null;
  /** Lo que no vio nadie más en la app. */
  joyas: { cantidad: number; titulos: TituloPerfil[] } | null;
}

/** Cada título reparte un punto entre sus genes. Los porcentajes suman 100. */
function mezclar(vistas: Vista[]): { nombre: string; pct: number }[] {
  const suma = new Map<string, number>();
  for (const v of vistas) {
    const suyos = GENES.filter((g) => v.generos.some((x) => g.si.test(x))).map((g) => g.nombre);
    const cuentan = suyos.length > 1 ? suyos.filter((g) => g !== "Drama") : suyos;
    for (const g of cuentan) suma.set(g, (suma.get(g) ?? 0) + 1 / cuentan.length);
  }
  const orden = [...suma].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const todo = orden.reduce((n, [, x]) => n + x, 0);
  const genes = orden.map(([nombre, x]) => ({ nombre, pct: Math.floor((x / todo) * 100), resto: ((x / todo) * 100) % 1 }));
  let faltan = 100 - genes.reduce((n, g) => n + g.pct, 0);
  for (const g of [...genes].sort((a, b) => b.resto - a.resto)) if (faltan-- > 0) g.pct++;
  return genes.filter((g) => g.pct > 0).map(({ nombre, pct }) => ({ nombre, pct }));
}

const media = (ns: number[]) => ns.reduce((a, b) => a + b, 0) / ns.length;
const corto = ({ media, id, titulo, poster }: TituloPerfil): TituloPerfil => ({ media, id, titulo, poster });

export async function getAdn(solo: Media | null): Promise<Adn | null> {
  const { sql, yo } = await mio();
  void completarReparto().catch(() => {});
  const [[u], todas, gente] = await Promise.all([
    sql<{ nombre: string }[]>`select nombre from usuarios where id = ${yo}`,
    getVistas(),
    getParecidos().catch(() => null),
  ]);
  const vistas = solo ? todas.filter((v) => v.media === solo) : todas;
  if (vistas.length < (solo ? ADN_PARTE_MIN : ADN_MIN)) return null;

  const puntuadas = vistas.filter((v): v is Vista & { nota: number } => v.nota != null).sort((a, b) => b.nota - a.nota);
  const mejores = [...puntuadas, ...vistas.filter((v) => v.nota == null)];
  const genes = mezclar(vistas);

  const conAnio = vistas.flatMap((v) => (/^\d{4}/.test(v.fecha ?? "") ? [{ titulo: v.titulo, anio: Number(v.fecha!.slice(0, 4)) }] : []));
  const porAnio = new Map<number, number>();
  for (const v of conAnio) porAnio.set(v.anio, (porAnio.get(v.anio) ?? 0) + 1);
  const [mejorAnio] = [...porAnio].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const ultimo = Math.max(...porAnio.keys());
  // Diez años de barras, corridos para atrás si el mejor quedó afuera.
  const hasta = mejorAnio && mejorAnio[0] < ultimo - 9 ? mejorAnio[0] + 4 : ultimo;

  const actores = new Map<number, Adn["caras"][number]>();
  for (const v of mejores)
    for (const a of v.reparto ?? []) {
      const x = actores.get(a.id) ?? { nombre: a.nombre, foto: a.foto, titulos: [] };
      x.titulos.push(v.titulo);
      actores.set(a.id, x);
    }

  const largas = [...vistas].sort((a, b) => b.minutos - a.minutos)[0];
  const comparables = puntuadas.filter((v): v is typeof v & { tmdb: number } => v.tmdb != null && v.tmdb > 0);
  const lejos = [...comparables].sort((a, b) => b.nota - b.tmdb - (a.nota - a.tmdb));
  const [primera, ultima] = [lejos[0], lejos[lejos.length - 1]];
  const conTmdb = (v: (typeof comparables)[number]) => ({ ...corto(v), nota: v.nota, tmdb: v.tmdb });
  const solas = gente && gente.otros.size > 0 ? mejores.filter((v) => !gente.otros.has(`${v.media}:${v.id}`)) : [];

  return {
    media: solo,
    nombre: u.nombre,
    total: vistas.length,
    series: vistas.filter((v) => v.media === "tv").length,
    pelis: vistas.filter((v) => v.media === "movie").length,
    capitulos: vistas.reduce((n, v) => n + v.capitulos, 0),
    horas: Math.round(vistas.reduce((n, v) => n + v.minutos, 0) / 60),
    posters: [...new Set(mejores.map((v) => v.poster).filter((x): x is string => !!x))].slice(0, 16),
    genes,
    tipo: (GENES.find((g) => g.nombre === genes[0]?.nombre) ?? GENES[GENES.length - 1]).tipo,
    estrenos:
      porAnio.size > 1
        ? {
            anio: mejorAnio[0],
            cantidad: mejorAnio[1],
            barras: Array.from({ length: 10 }, (_, i) => ({ anio: hasta - 9 + i, n: porAnio.get(hasta - 9 + i) ?? 0 })),
            vieja: [...conAnio].sort((a, b) => a.anio - b.anio)[0],
          }
        : null,
    caras: [...actores.values()]
      .filter((a) => a.titulos.length > 1)
      .sort((a, b) => b.titulos.length - a.titulos.length || Number(!!b.foto) - Number(!!a.foto))
      .slice(0, 3),
    larga: largas?.minutos ? { ...corto(largas), capitulos: largas.capitulos, minutos: largas.minutos } : null,
    notas:
      puntuadas.length >= 3
        ? {
            promedio: media(puntuadas.map((v) => v.nota)),
            barras: Array.from({ length: 10 }, (_, i) => puntuadas.filter((v) => v.nota === i + 1).length),
            tmdb: comparables.length >= 3 ? media(comparables.map((v) => v.nota)) - media(comparables.map((v) => v.tmdb)) : null,
          }
        : null,
    intocables: (["movie", "tv"] as const).flatMap((m) => {
      const suyas = puntuadas.filter((v) => v.media === m);
      if (suyas.length < 2) return [];
      const altas = suyas.filter((v) => v.nota === suyas[0].nota);
      return [{ media: m, nota: suyas[0].nota, cantidad: altas.length, titulos: altas.slice(0, 5).map((v) => ({ ...corto(v), nota: v.nota })) }];
    }),
    amor: primera && primera.nota - primera.tmdb >= 1 ? conTmdb(primera) : null,
    odio: ultima && ultima.tmdb - ultima.nota >= 1 ? conTmdb(ultima) : null,
    gemelo: solo ? null : (gente?.gemelo ?? null),
    opuesto: solo ? null : (gente?.opuesto ?? null),
    joyas: !solo && solas.length >= 3 ? { cantidad: solas.length, titulos: solas.filter((v) => v.poster).slice(0, 6).map(corto) } : null,
  };
}

/** Para la entrada en Perfil: cuántas hay de cada tipo y algunos pósters. */
export async function getEntradaAdn(): Promise<{ series: number; pelis: number; posters: string[] }> {
  const { sql, mis } = await mio();
  const filas = await sql<{ media: Media; poster: string | null }[]>`
    select media, poster from ${mis.titulos()} where estado = 'vista' order by nota desc nulls last, terminado_en desc nulls last`;
  return {
    series: filas.filter((f) => f.media === "tv").length,
    pelis: filas.filter((f) => f.media === "movie").length,
    posters: filas.map((f) => f.poster).filter((x): x is string => !!x).slice(0, 7),
  };
}
