import { Explorar } from "@/components/Explorar";
import type { OpcionesFiltros } from "@/components/HojaFiltros";
import { getGeneros, getProveedores } from "@/lib/tmdb";
import { leerFiltros } from "@/lib/filtros";
import { hoy } from "@/lib/fechas";

export const dynamic = "force-dynamic";

export default async function Inicio({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) if (typeof v === "string") params.set(k, v);

  // Si TMDB falla acá, la pantalla igual carga (sin opciones de género/plataforma).
  const [generos, proveedores] = await Promise.all([
    getGeneros().catch(() => []),
    getProveedores().catch(() => []),
  ]);

  const opciones: OpcionesFiltros = {
    generos: generos.map((g) => g.nombre),
    proveedores,
    anioMax: Number(hoy().slice(0, 4)) + 1,
  };

  return <Explorar iniciales={leerFiltros(params)} opciones={opciones} />;
}
