import { Explorar, type OpcionesFiltros, type PaginaExplorar } from "@/components/Explorar";
import { explorar, getGeneros, getProveedores } from "@/lib/tmdb";
import { Suspense } from "react";
import { getEstados } from "@/lib/biblioteca";
import { idsSeguidos, mapaDeSeguidos } from "@/lib/actores";
import { FilaActores, FilaParaVos, FilaVuelven } from "@/components/Destacados";
import { Portada, PortadaCargando } from "@/components/Portada";
import { leerFiltros } from "@/lib/filtros";
import { pedirUsuario } from "@/lib/usuario";
import { hoy } from "@/lib/fechas";

export const dynamic = "force-dynamic";

export default async function Inicio({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) if (typeof v === "string") params.set(k, v);

  await pedirUsuario(params.size ? `/?${params}` : "/");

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

  return (
    <Explorar
      iniciales={filtros}
      opciones={opciones}
      primera={primera}
      portada={
        <Suspense fallback={<PortadaCargando />}>
          <Portada respaldo={primera?.items ?? []} />
        </Suspense>
      }
      filas={[FilaVuelven, FilaParaVos, FilaActores].map((Fila, i) => (
        <Suspense key={i} fallback={null}>
          <Fila />
        </Suspense>
      ))}
    />
  );
}

/**
 * La primera tanda de resultados viene ya en el HTML: la pantalla aparece con
 * pósters sin esperar a que cargue el JavaScript y haga otro pedido. Si falla,
 * devuelve null y el navegador la pide como antes.
 */
async function primeraPagina(filtros: ReturnType<typeof leerFiltros>): Promise<PaginaExplorar | null> {
  try {
    const [{ items, hayMas, page }, estados, actores] = await Promise.all([
      (filtros.prometen ? idsSeguidos().catch(() => new Set<number>()) : Promise.resolve(undefined)).then((s) =>
        explorar(filtros, 1, s)
      ),
      getEstados(),
      mapaDeSeguidos(),
    ]);
    let conEstado = items.map((i) => {
      const k = `${i.media}:${i.id}`;
      return { ...i, estado: estados.get(k) ?? null, actor: actores.get(k) ?? null };
    });
    if (filtros.ocultarVistas) conEstado = conEstado.filter((i) => i.estado !== "vista");
    return { items: conEstado, hayMas, page };
  } catch {
    return null;
  }
}
