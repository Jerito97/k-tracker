import { NextResponse } from "next/server";
import { fechaCorta, hoy } from "@/lib/fechas";
import { tamano } from "@/lib/imagenes";
import { TEXTO_COREANO, TEXTO_FIJO, dibujar, esModelo, portadas } from "@/lib/laminas";
import { getResumenAnual } from "@/lib/resumen";
import { imagenComoDataUrl, lamina } from "@/lib/tarjeta";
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
  const fotos = await Promise.all(portadas(r, modelo).map((x) => imagenComoDataUrl(tamano(x, "w500"))));
  return lamina(dibujar(modelo, r, fotos), { texto, coreano: `${TEXTO_COREANO} ${r.tipo.ko}`, sans: modelo === "pasaje" });
}
