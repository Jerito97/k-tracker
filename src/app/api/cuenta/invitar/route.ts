import { NextRequest, NextResponse } from "next/server";
import { crearInvitacion } from "@/lib/usuario";
import { errorJson } from "../../_util";

/** Link de un solo uso. Con `usuario`, sirve para que esa persona ponga una contraseña nueva. */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { usuario?: unknown } | null;
  const usuario = body?.usuario;
  if (usuario !== undefined && !Number.isInteger(usuario)) {
    return NextResponse.json({ error: "Usuario inválido." }, { status: 400 });
  }
  try {
    return NextResponse.json({ codigo: await crearInvitacion((usuario as number | undefined) ?? null) });
  } catch (err) {
    return errorJson(err);
  }
}
