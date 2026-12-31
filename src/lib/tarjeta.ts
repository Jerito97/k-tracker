import "server-only";
import { ImageResponse } from "next/og";

/* Lo que comparten las imágenes para compartir: fuentes y fotos en el formato que entiende el generador. */

const MES = 30 * 86400;

/** Pide a Google Fonts solo los caracteres que se usan (en TTF, que es lo que entiende el generador). */
export async function fuente(familia: string, peso: number, texto: string, italica = false): Promise<ArrayBuffer | null> {
  try {
    const eje = italica ? `ital,wght@1,${peso}` : `wght@${peso}`;
    const url = `https://fonts.googleapis.com/css2?family=${familia.replace(/ /g, "+")}:${eje}&text=${encodeURIComponent(texto)}`;
    const css = await (await fetch(url, { next: { revalidate: MES } })).text();
    const archivo = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!archivo) return null;
    const res = await fetch(archivo, { next: { revalidate: MES } });
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export async function imagenComoDataUrl(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { next: { revalidate: MES } });
    if (!res.ok) return null;
    const tipo = res.headers.get("content-type") ?? "image/jpeg";
    if (!tipo.startsWith("image/")) return null;
    return `data:${tipo};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

/** Una imagen vertical (1080×1920) con las fuentes de la app, pedidas solo con las letras que usa. */
export async function lamina(dibujo: React.ReactElement, letras: { texto: string; coreano: string; sans?: boolean }) {
  const { texto, coreano, sans } = letras;
  const [serif, italica, kr, krNegrita, inter, interNegrita] = await Promise.all([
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
  return new ImageResponse(dibujo, {
    width: 1080,
    height: 1920,
    fonts: fonts.length ? fonts : undefined,
    headers: { "Cache-Control": "private, no-store" },
  });
}
