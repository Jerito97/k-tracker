import { NextResponse } from "next/server";
import { Aviso, NoAutorizado } from "@/lib/usuario";

export function errorJson(err: unknown, status = 500) {
  if (err instanceof NoAutorizado) return NextResponse.json({ error: err.message }, { status: 401 });
  if (err instanceof Aviso) return NextResponse.json({ error: err.message }, { status: 400 });
  const mensaje = err instanceof Error ? err.message : "Error desconocido";
  console.error(err);
  return NextResponse.json({ error: mensaje }, { status });
}

export function idValido(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}
