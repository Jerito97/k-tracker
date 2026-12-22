import { NextResponse } from "next/server";
import { capitulosDeHoy } from "@/lib/semana";
import { errorJson } from "../_util";

export const dynamic = "force-dynamic";

/** Cuántos capítulos de lo que estoy viendo salen hoy (y no vi todavía). */
export async function GET() {
  try {
    return NextResponse.json({ capitulos: await capitulosDeHoy() });
  } catch (err) {
    return errorJson(err);
  }
}
