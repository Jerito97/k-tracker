import { NextRequest, NextResponse } from "next/server";
import { guardarEntrada, quitarEntrada, type Cambios } from "@/lib/biblioteca";
import { esEstado, esMedia } from "@/lib/types";
import { errorJson, idValido } from "../../../_util";

type Ctx = { params: { media: string; id: string } };

function parsear(params: Ctx["params"]) {
  const id = idValido(params.id);
  if (!esMedia(params.media) || !id) return null;
  return { media: params.media, id };
}

export async function PUT(req: NextRequest, { params }: Ctx) {
  const ref = parsear(params);
  if (!ref) return NextResponse.json({ error: "Título inválido." }, { status: 400 });

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const cambios: Cambios = {};

  if ("estado" in body) {
    if (!esEstado(body.estado)) return NextResponse.json({ error: "Estado inválido." }, { status: 400 });
    cambios.estado = body.estado;
  }
  if ("nota" in body) {
    const n = body.nota;
    if (n !== null && !(Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 10)) {
      return NextResponse.json({ error: "La nota va del 1 al 10." }, { status: 400 });
    }
    cambios.nota = n as number | null;
  }
  if ("resena" in body) {
    const r = body.resena;
    if (r !== null && typeof r !== "string") {
      return NextResponse.json({ error: "Reseña inválida." }, { status: 400 });
    }
    cambios.resena = typeof r === "string" ? r.trim().slice(0, 5000) || null : null;
  }

  try {
    const entrada = await guardarEntrada(ref.media, ref.id, cambios);
    return NextResponse.json({ entrada });
  } catch (err) {
    return errorJson(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const ref = parsear(params);
  if (!ref) return NextResponse.json({ error: "Título inválido." }, { status: 400 });
  try {
    await quitarEntrada(ref.media, ref.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorJson(err);
  }
}
