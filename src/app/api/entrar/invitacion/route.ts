import { NextRequest } from "next/server";
import { usarInvitacion } from "@/lib/usuario";
import { conSesion } from "../../_sesion";
import { errorJson } from "../../_util";

/** Usa un link de invitación: crea la cuenta (o cambia la contraseña) y entra. */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const texto = (k: string) => (typeof body?.[k] === "string" ? (body[k] as string) : "");
  try {
    return conSesion(await usarInvitacion(texto("codigo"), texto("nombre"), texto("password")));
  } catch (err) {
    return errorJson(err);
  }
}
