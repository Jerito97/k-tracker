import { NextRequest, NextResponse } from "next/server";
import { COOKIE, FORMA_COOKIE, passwordConfigurada } from "@/lib/auth";

/**
 * Primer filtro, sin ir a la base: sin cookie de sesión no se pasa. De quién es
 * la sesión y si vale lo decide `usuarioActual` (lib/usuario.ts) en cada página
 * y en cada consulta.
 */
export function middleware(req: NextRequest) {
  // Sin contraseña configurada: libre en desarrollo, bloqueado en producción.
  if (!passwordConfigurada()) {
    if (process.env.NODE_ENV !== "production") return NextResponse.next();
    return bloquear(req);
  }
  if (FORMA_COOKIE.test(req.cookies.get(COOKIE)?.value ?? "")) return NextResponse.next();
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
