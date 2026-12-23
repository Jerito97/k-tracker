import { NextRequest, NextResponse } from "next/server";
import { cambiarNombre } from "@/lib/usuario";
import { errorJson } from "../_util";

export async function PUT(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { nombre?: unknown } | null;
  try {
    return NextResponse.json({ nombre: await cambiarNombre(typeof body?.nombre === "string" ? body.nombre : "") });
  } catch (err) {
    return errorJson(err);
  }
}
