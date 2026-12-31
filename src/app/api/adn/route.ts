import { NextResponse } from "next/server";
import { getAdn } from "@/lib/adn";
import { tamano } from "@/lib/imagenes";
import { COREANO_ADN, TEXTO_ADN, dibujarAdn, esModeloAdn, portadasAdn } from "@/lib/laminas-adn";
import { imagenComoDataUrl, lamina } from "@/lib/tarjeta";
import { esMedia } from "@/lib/types";
import { errorJson } from "../_util";

/** Tu ADN en una imagen. `?modelo=` elige el diseño y `?de=tv|movie`, el de un solo tipo. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const modelo = q.get("modelo") ?? "helice";
  const de = q.get("de");
  if (!esModeloAdn(modelo) || (de && !esMedia(de))) return NextResponse.json({ error: "ADN inválido." }, { status: 400 });
  let a: Awaited<ReturnType<typeof getAdn>>;
  try {
    a = await getAdn(de && esMedia(de) ? de : null);
  } catch (err) {
    return errorJson(err);
  }
  if (!a) return NextResponse.json({ error: "Todavía no hay suficiente para tu ADN." }, { status: 404 });
  const fotos = (await Promise.all(portadasAdn(a, modelo).map((x) => imagenComoDataUrl(tamano(x, "w342"))))).filter((x): x is string => !!x);
  const texto = [TEXTO_ADN, a.nombre, a.tipo.nombre, a.tipo.frase, ...a.genes.map((g) => g.nombre), ...a.caras.map((c) => c.nombre)].join(" ");
  return lamina(dibujarAdn(modelo, a, fotos), { texto, coreano: `${COREANO_ADN} ${a.tipo.ko}`, sans: modelo !== "afiche" });
}
