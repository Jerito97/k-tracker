import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import { fechaCorta, hoy } from "@/lib/fechas";
import { tamano } from "@/lib/imagenes";
import { TEXTO_COREANO, TEXTO_FIJO, dibujar, esModelo, portadas } from "@/lib/laminas";
import { getResumenAnual } from "@/lib/resumen";
import { fuente, imagenComoDataUrl } from "@/lib/tarjeta";
import { errorJson } from "../../_util";

/** El año en una imagen para mandar a alguien. `?modelo=` elige el diseño (ver lib/laminas.tsx). */
export async function GET(req: Request, { params }: { params: { anio: string } }) {
  const modelo = new URL(req.url).searchParams.get("modelo") ?? "ticket";
  if (!/^(19|20)\d{2}$/.test(params.anio) || !esModelo(modelo)) {
    return NextResponse.json({ error: "Resumen inválido." }, { status: 400 });
  }
  let r: Awaited<ReturnType<typeof getResumenAnual>>;
  try {
    r = await getResumenAnual(Number(params.anio));
  } catch (err) {
    return errorJson(err);
  }
  if (!r) return NextResponse.json({ error: "Todavía no hay suficiente para un resumen." }, { status: 404 });

  const texto = [
    TEXTO_FIJO,
    r.nombre,
    r.tipo.nombre,
    r.generos[0]?.nombre ?? "",
    r.cara?.nombre ?? "",
    fechaCorta(hoy()),
    ...[...r.series5, ...r.pelis5].map((t) => t.titulo),
  ].join(" ");
  const coreano = `${TEXTO_COREANO} ${r.tipo.ko}`;
  const sans = modelo === "pasaje";

  const [fotos, serif, italica, kr, krNegrita, inter, interNegrita] = await Promise.all([
    Promise.all(portadas(r, modelo).map((x) => imagenComoDataUrl(tamano(x, "w500")))),
    fuente("Cormorant Garamond", 700, texto),
    fuente("Cormorant Garamond", 600, "Ramyeon Air", true),
    fuente("Noto Serif KR", 500, `${texto} ${coreano}`),
    fuente("Noto Serif KR", 700, `${texto} ${coreano}`),
    sans ? fuente("Inter", 500, texto) : null,
    sans ? fuente("Inter", 700, texto) : null,
  ]);
  const fonts = [
    serif && { name: "Cormorant", data: serif, weight: 700 as const, style: "normal" as const },
    italica && { name: "Cormorant", data: italica, weight: 600 as const, style: "italic" as const },
    kr && { name: "NotoKR", data: kr, weight: 500 as const, style: "normal" as const },
    krNegrita && { name: "NotoKR", data: krNegrita, weight: 700 as const, style: "normal" as const },
    inter && { name: "Inter", data: inter, weight: 500 as const, style: "normal" as const },
    interNegrita && { name: "Inter", data: interNegrita, weight: 700 as const, style: "normal" as const },
  ].filter(Boolean) as { name: string; data: ArrayBuffer; weight: 500 | 600 | 700; style: "normal" | "italic" }[];

  return new ImageResponse(dibujar(modelo, r, fotos), {
    width: 1080,
    height: 1920,
    fonts: fonts.length ? fonts : undefined,
    headers: { "Cache-Control": "private, no-store" },
  });
}
