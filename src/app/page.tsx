import { Explorar, type OpcionesFiltros, type PaginaExplorar } from "@/components/Explorar";
import { explorar, getGeneros, getProveedores } from "@/lib/tmdb";
import { getEstados } from "@/lib/biblioteca";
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
  const filtros = leerFiltros(params);
  const [generos, proveedores, primera] = await Promise.all([
    getGeneros().catch(() => []),
    getProveedores().catch(() => []),
    primeraPagina(filtros),
  ]);

  const opciones: OpcionesFiltros = {
    generos: generos.map((g) => g.nombre),
    proveedores,
    anioMax: Number(hoy().slice(0, 4)) + 1,
  };

  return <Explorar iniciales={filtros} opciones={opciones} primera={primera} />;
}

/**
 * La primera tanda de resultados viene ya en el HTML: la pantalla aparece con
 * pósters sin esperar a que cargue el JavaScript y haga otro pedido. Si falla,
 * devuelve null y el navegador la pide como antes.
 */
async function primeraPagina(filtros: ReturnType<typeof leerFiltros>): Promise<PaginaExplorar | null> {
  try {
    const [{ items, hayMas, page }, estados] = await Promise.all([explorar(filtros, 1), getEstados()]);
    let conEstado = items.map((i) => ({ ...i, estado: estados.get(`${i.media}:${i.id}`) ?? null }));
    if (filtros.ocultarVistas) conEstado = conEstado.filter((i) => i.estado !== "vista");
    return { items: conEstado, hayMas, page };
  } catch {
    return null;
  }
}
