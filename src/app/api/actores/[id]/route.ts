import { NextResponse } from "next/server";
import { dejarDeSeguir, seguir } from "@/lib/actores";
import { getPersona } from "@/lib/tmdb";
import { errorJson, idValido } from "../../_util";

type Ctx = { params: { id: string } };

/** Seguir a un actor o actriz (nombre y foto salen de TMDB, no del navegador). */
export async function PUT(_req: Request, { params }: Ctx) {
  const id = idValido(params.id);
  if (!id) return NextResponse.json({ error: "Persona inválida." }, { status: 400 });
  try {
    const p = await getPersona(id);
    await seguir({ id, nombre: p.nombre, foto: p.foto });
    return NextResponse.json({ siguiendo: true });
  } catch (err) {
    return errorJson(err);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const id = idValido(params.id);
  if (!id) return NextResponse.json({ error: "Persona inválida." }, { status: 400 });
  try {
    await dejarDeSeguir(id);
    return NextResponse.json({ siguiendo: false });
  } catch (err) {
    return errorJson(err);
  }
}
