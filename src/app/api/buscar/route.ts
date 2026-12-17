import { NextRequest, NextResponse } from "next/server";
import { buscar } from "@/lib/tmdb";
import { getEstados } from "@/lib/biblioteca";
import { errorJson } from "../_util";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    if (q.length < 2) return NextResponse.json({ items: [] });
    const [items, estados] = await Promise.all([buscar(q), getEstados()]);
    return NextResponse.json({
      items: items.map((i) => ({ ...i, estado: estados.get(`${i.media}:${i.id}`) ?? null })),
    });
  } catch (err) {
    return errorJson(err);
  }
}
