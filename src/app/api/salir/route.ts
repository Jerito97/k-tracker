import { NextRequest, NextResponse } from "next/server";
import { COOKIE } from "@/lib/auth";
import { salir } from "@/lib/usuario";

export async function POST(req: NextRequest) {
  await salir(req.cookies.get(COOKIE)?.value).catch(() => {}); // la cookie se borra igual
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE);
  return res;
}
