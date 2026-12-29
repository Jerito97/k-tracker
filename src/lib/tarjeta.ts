import "server-only";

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
