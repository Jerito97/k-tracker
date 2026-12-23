import { NextRequest, NextResponse } from "next/server";
import { passwordConfigurada } from "@/lib/auth";
import { entrar } from "@/lib/usuario";
import { conSesion } from "../_sesion";
import { errorJson } from "../_util";

export async function POST(req: NextRequest) {
  if (!passwordConfigurada()) {
    return NextResponse.json(
      { error: "Falta configurar ILGI_PASSWORD en las variables de entorno." },
      { status: 500 }
    );
  }
  const body = (await req.json().catch(() => null)) as { nombre?: unknown; password?: unknown } | null;
  const nombre = typeof body?.nombre === "string" ? body.nombre.slice(0, 100) : "";
  const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
  try {
    const codigo = await entrar(nombre, password);
    if (codigo) return conSesion(codigo);
  } catch (err) {
    return errorJson(err);
  }
  await new Promise((r) => setTimeout(r, 800)); // frena intentos a lo bruto
  return NextResponse.json({ error: "El nombre o la contraseña no van." }, { status: 401 });
}
