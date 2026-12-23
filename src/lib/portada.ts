import "server-only";
import { cache } from "react";
import { novedadesDeSeguidos } from "./actores";
import { getEstados } from "./biblioteca";
import { getParaVos } from "./paravos";
import { getVuelven } from "./vuelven";
import { getDetalle } from "./tmdb";
import { diasHasta, fechaCorta, hoy } from "./fechas";
import type { Estado, TituloResumen } from "./types";

/** Lo propio de Explorar. Se calcula una sola vez por visita aunque lo usen la portada y las tres filas. */
export const paraVos = cache(() => getParaVos().catch(() => []));
export const deTusActores = cache(() => novedadesDeSeguidos().catch(() => []));
export const vuelven = cache(() => getVuelven().catch((): Awaited<ReturnType<typeof getVuelven>> => new Map()));
export const estados = cache(() => getEstados().catch(() => new Map<string, Estado>()));

export interface Portada {
  titulo: TituloResumen;
  /** Por qué está ahí: "Con IU, que seguís", "Si te gustó Signal". */
  motivo: string;
  generos: string[];
}

/**
 * El título grande de arriba de Explorar: algo que no está en mi lista, de los
 * actores que sigo o recomendado por lo que me gustó. Cambia una vez por día.
 */
export async function getPortada(respaldo: TituloResumen[]): Promise<Portada | null> {
  const [novedades, recomendadas, mios] = await Promise.all([deTusActores(), paraVos(), estados()]);
  const nueva = (t: TituloResumen) => t.poster && !mios.has(`${t.media}:${t.id}`);

  const candidatas: { titulo: TituloResumen; motivo: string }[] = [
    ...novedades
      .filter(nueva)
      .slice(0, 3)
      .map((t) => ({ titulo: t, motivo: `Con ${t.actor.replaceAll(" · ", " y ")}, que seguís` })),
    ...recomendadas
      .filter(nueva)
      .slice(0, 6)
      .map((t) => ({ titulo: t, motivo: `Si te gustó ${t.por}` })),
  ];
  if (candidatas.length === 0) {
    candidatas.push(
      ...respaldo
        .filter(nueva)
        .slice(0, 5)
        .map((t) => ({ titulo: t, motivo: t.fecha && t.fecha > hoy() ? "Se viene" : "Para descubrir" }))
    );
  }
  if (candidatas.length === 0) return null;

  const dia = Math.floor(Date.parse(`${hoy()}T00:00:00Z`) / 86_400_000);
  const elegida = candidatas[dia % candidatas.length];
  const d = await getDetalle(elegida.titulo.media, elegida.titulo.id).catch(() => null);
  return { ...elegida, generos: (d?.generos ?? []).slice(0, 2) };
}

/** "Sale mañana", "En 12 días", "Sale el 5 feb" o el año si ya se estrenó. */
export function cuandoSale(fecha: string): string {
  if (!fecha) return "";
  const d = diasHasta(fecha);
  if (d < 0) return fecha.slice(0, 4);
  if (d === 0) return "Sale hoy";
  if (d === 1) return "Sale mañana";
  return d < 30 ? `En ${d} días` : `Sale el ${fechaCorta(fecha, true)}`;
}
