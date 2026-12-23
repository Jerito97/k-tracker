import { NextResponse } from "next/server";
import { COOKIE, UN_ANIO } from "@/lib/auth";

export function conSesion(codigo: string) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, codigo, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: UN_ANIO,
  });
  return res;
}
