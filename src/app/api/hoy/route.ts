import { NextResponse } from "next/server";
import { hayAmigos } from "@/lib/amigos";
import { capitulosDeHoy } from "@/lib/semana";
import { errorJson } from "../_util";

export const dynamic = "force-dynamic";

/** Para la barra de abajo: capítulos de lo que estoy viendo que salen hoy (y no vi), y si hay alguien más anotado. */
export async function GET() {
  try {
    const [capitulos, amigos] = await Promise.all([capitulosDeHoy(), hayAmigos()]);
    return NextResponse.json({ capitulos, amigos });
  } catch (err) {
    return errorJson(err);
  }
}
