import { NextRequest, NextResponse } from "next/server";
import { COOKIE, UN_ANIO, iguales, passwordConfigurada, tokenPara } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const password = passwordConfigurada();
  if (!password) {
    return NextResponse.json(
      { error: "Falta configurar ILGI_PASSWORD en las variables de entorno." },
      { status: 500 }
    );
  }
  const body = (await req.json().catch(() => ({}))) as { password?: string };
  const intento = typeof body.password === "string" ? body.password : "";
  const [esperado, recibido] = await Promise.all([tokenPara(password), tokenPara(intento)]);

  if (!iguales(esperado, recibido)) {
    await new Promise((r) => setTimeout(r, 800)); // frena intentos a lo bruto
    return NextResponse.json({ error: "Contraseña incorrecta." }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, esperado, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: UN_ANIO,
  });
  return res;
}
