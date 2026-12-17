import { NextRequest, NextResponse } from "next/server";
import { explorar } from "@/lib/tmdb";
import { getEstados } from "@/lib/biblioteca";
import { leerFiltros } from "@/lib/filtros";
import { errorJson } from "../_util";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const params = req.nextUrl.searchParams;
    const filtros = leerFiltros(params);
    const page = Math.min(Math.max(Number(params.get("page")) || 1, 1), 500);

    const [{ items, hayMas, page: ultima }, estados] = await Promise.all([explorar(filtros, page), getEstados()]);
    let conEstado = items.map((i) => ({ ...i, estado: estados.get(`${i.media}:${i.id}`) ?? null }));
    if (filtros.ocultarVistas) conEstado = conEstado.filter((i) => i.estado !== "vista");

    return NextResponse.json({ items: conEstado, hayMas, page: ultima });
  } catch (err) {
    return errorJson(err);
  }
}
