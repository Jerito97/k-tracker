import { NextResponse } from "next/server";

export function errorJson(err: unknown, status = 500) {
  const mensaje = err instanceof Error ? err.message : "Error desconocido";
  console.error(err);
  return NextResponse.json({ error: mensaje }, { status });
}

export function idValido(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}
