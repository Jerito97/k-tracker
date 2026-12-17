import { NextRequest, NextResponse } from "next/server";
import { COOKIE, iguales, passwordConfigurada, tokenPara } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  const password = passwordConfigurada();

  // Sin contraseña configurada: libre en desarrollo, bloqueado en producción.
  if (!password) {
    if (process.env.NODE_ENV !== "production") return NextResponse.next();
    return bloquear(req);
  }

  const cookie = req.cookies.get(COOKIE)?.value;
  if (cookie && iguales(cookie, await tokenPara(password))) return NextResponse.next();
  return bloquear(req);
}

function bloquear(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Sesión vencida. Volvé a entrar." }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/entrar";
  url.search = "";
  const destino = req.nextUrl.pathname + req.nextUrl.search;
  if (destino !== "/") url.searchParams.set("volver", destino);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/((?!entrar|api/entrar|_next/|icons/|sw.js|manifest.webmanifest|favicon.ico|apple-touch-icon).*)",
  ],
};
