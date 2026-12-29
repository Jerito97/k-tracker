import { NextRequest, NextResponse } from "next/server";
import { cambiarFechaTerminado, guardarEntrada, quitarEntrada, type Cambios } from "@/lib/biblioteca";
import { hoy } from "@/lib/fechas";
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

  // Cambiar el día en que lo terminé (va solo, sin otros cambios).
  if ("terminadoEn" in body) {
    const f = body.terminadoEn;
    const valida =
      typeof f === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(f) &&
      fechaReal(f) && // descarta "31 de febrero" o "mes 13"
      f >= "1990-01-01" &&
      f <= hoy();
    if (!valida) {
      return NextResponse.json({ error: "Fecha inválida." }, { status: 400 });
    }
    try {
      const entrada = await cambiarFechaTerminado(ref.media, ref.id, f);
      return NextResponse.json({ entrada });
    } catch (err) {
      return errorJson(err, 400);
    }
  }
  const cambios: Cambios = {};

  if ("estado" in body) {
    if (!esEstado(body.estado)) return NextResponse.json({ error: "Estado inválido." }, { status: 400 });
    cambios.estado = body.estado;
    cambios.aMano = true;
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

function fechaReal(f: string): boolean {
  const d = new Date(`${f}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f;
}
