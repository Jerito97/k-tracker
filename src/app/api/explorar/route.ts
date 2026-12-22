import { NextRequest, NextResponse } from "next/server";
import { explorar } from "@/lib/tmdb";
import { getEstados } from "@/lib/biblioteca";
import { idsSeguidos, mapaDeSeguidos } from "@/lib/actores";
import { leerFiltros } from "@/lib/filtros";
import { errorJson } from "../_util";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const params = req.nextUrl.searchParams;
    const filtros = leerFiltros(params);
    const page = Math.min(Math.max(Number(params.get("page")) || 1, 1), 500);

    const [{ items, hayMas, page: ultima }, estados, actores] = await Promise.all([
      (filtros.prometen ? idsSeguidos().catch(() => new Set<number>()) : Promise.resolve(undefined)).then((s) =>
        explorar(filtros, page, s)
      ),
      getEstados(),
      mapaDeSeguidos(),
    ]);
    let conEstado = items.map((i) => {
      const k = `${i.media}:${i.id}`;
      return { ...i, estado: estados.get(k) ?? null, actor: actores.get(k) ?? null };
    });
    if (filtros.ocultarVistas) conEstado = conEstado.filter((i) => i.estado !== "vista");

    return NextResponse.json({ items: conEstado, hayMas, page: ultima });
  } catch (err) {
    return errorJson(err);
  }
}
