import { NextResponse } from "next/server";
import { getEstados } from "@/lib/biblioteca";
import { errorJson } from "../_util";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ estados: Object.fromEntries(await getEstados()) });
  } catch (err) {
    return errorJson(err);
  }
}
