import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import { getEntrada } from "@/lib/biblioteca";
import { anio, diaArgentina, fechaCorta } from "@/lib/fechas";
import { tamano } from "@/lib/imagenes";
import { esMedia } from "@/lib/types";
import { errorJson, idValido } from "../../../_util";

/**
 * Tarjeta para compartir (1080×1920, formato historia): póster, títulos, mi
 * nota y mi reseña. Siempre en la paleta clara de la app.
 */

const ANCHO = 1080;
const ALTO = 1920;
const MES = 30 * 86400;

const C = {
  fondo: "#f8efea",
  rosa: "#f2d9dc",
  tinta: "#2a1a1f",
  tinta2: "#6f5a60",
  vino: "#8e2f4a",
  acento: "#c4607a",
  apagado: "#ead6d8",
  papel: "rgba(255, 252, 250, 0.85)",
};

type Ctx = { params: { media: string; id: string } };

/** Pide a Google Fonts solo los caracteres que se usan (en TTF, que es lo que entiende el generador). */
async function fuente(familia: string, peso: number, texto: string, italica = false): Promise<ArrayBuffer | null> {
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

async function imagenComoDataUrl(url: string | null): Promise<string | null> {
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

/** Corta la reseña en un largo que entra en la tarjeta, sin partir palabras. */
function recortar(texto: string, max: number): string {
  const limpio = texto.replace(/\s+/g, " ").trim();
  if (limpio.length <= max) return limpio;
  return limpio.slice(0, max).replace(/\s+\S*$/, "") + "…";
}

export async function GET(_req: Request, { params }: Ctx) {
  const id = idValido(params.id);
  if (!esMedia(params.media) || !id) return NextResponse.json({ error: "Título inválido." }, { status: 400 });
  let e: Awaited<ReturnType<typeof getEntrada>>;
  try {
    e = await getEntrada(params.media, id);
  } catch (err) {
    return errorJson(err);
  }
  if (!e) return NextResponse.json({ error: "No está en tu lista." }, { status: 404 });

  const tv = e.media === "tv";
  const ko =
    e.tituloOriginal && e.tituloOriginal !== e.titulo && /[\uac00-\ud7af]/.test(e.tituloOriginal)
      ? e.tituloOriginal
      : null;
  const resena = e.resena ? recortar(e.resena, 300) : null;
  const meta = [
    tv ? "Serie" : "Película",
    anio(e.fecha),
    tv && e.totalEpisodios ? `${e.totalEpisodios} capítulos` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const pie = e.terminadoEn
    ? `${tv ? "Terminada" : "Vista"} el ${fechaCorta(diaArgentina(e.terminadoEn))}`
    : "Mi reseña";

  const textoSerif = [e.titulo, "Ramyeon", "/10", String(e.nota ?? ""), "0123456789"].join(" ");
  const textoKr = [ko ?? "", "라면", meta, resena ?? "", pie, "“”…"].join(" ");

  const [poster, cormorant, cormorantItalica, kr, krNegrita] = await Promise.all([
    imagenComoDataUrl(tamano(e.poster, "w780")),
    fuente("Cormorant Garamond", 700, textoSerif),
    fuente("Cormorant Garamond", 600, "Ramyeon", true),
    fuente("Noto Serif KR", 400, textoKr),
    fuente("Noto Serif KR", 600, `${ko ?? ""}라면0123456789/`),
  ]);

  const fonts = [
    cormorant && { name: "Cormorant", data: cormorant, weight: 700 as const, style: "normal" as const },
    cormorantItalica && { name: "Cormorant", data: cormorantItalica, weight: 600 as const, style: "italic" as const },
    kr && { name: "NotoKR", data: kr, weight: 400 as const, style: "normal" as const },
    krNegrita && { name: "NotoKR", data: krNegrita, weight: 600 as const, style: "normal" as const },
  ].filter(Boolean) as { name: string; data: ArrayBuffer; weight: 400 | 600 | 700; style: "normal" | "italic" }[];

  const serif = cormorant ? "Cormorant" : "serif";
  const texto = kr ? "NotoKR" : "sans-serif";
  const conPoster = Boolean(poster);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "90px 80px 70px",
        backgroundColor: C.fondo,
        backgroundImage: `linear-gradient(180deg, ${C.rosa} 0%, ${C.fondo} 40%, ${C.fondo} 100%)`,
        color: C.tinta,
        fontFamily: texto,
      }}
    >
      {/* marca */}
      <div style={{ display: "flex", alignItems: "baseline", gap: 18, marginBottom: 44, color: C.vino }}>
        <span style={{ fontFamily: serif, fontStyle: "italic", fontWeight: 600, fontSize: 56 }}>Ramyeon</span>
        {kr && <span style={{ fontFamily: texto, fontWeight: 600, fontSize: 38 }}>라면</span>}
      </div>

      {/* contenido, centrado en el espacio que queda */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          flexGrow: 1,
          width: "100%",
          paddingBottom: 30,
        }}
      >
        {/* póster */}
        {conPoster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={poster!}
            alt=""
            width={resena ? 440 : 520}
            height={resena ? 660 : 780}
            style={{
              borderRadius: 28,
              objectFit: "cover",
              boxShadow: "0 30px 60px rgba(90, 40, 55, 0.28)",
            }}
          />
        ) : (
          <div style={{ display: "flex" }} />
        )}

        {/* títulos */}
        {ko && kr && (
          <div
            style={{
              display: "flex",
              marginTop: 54,
              fontFamily: texto,
              fontWeight: 600,
              fontSize: 56,
              lineHeight: 1.2,
            }}
          >
            {ko}
          </div>
        )}
        <div
          style={{
            display: "flex",
            marginTop: ko && kr ? 6 : 54,
            fontFamily: serif,
            fontWeight: 700,
            fontSize: e.titulo.length > 28 ? 58 : 72,
            lineHeight: 1.05,
            textAlign: "center",
            justifyContent: "center",
          }}
        >
          {e.titulo}
        </div>
        <div style={{ display: "flex", marginTop: 14, fontSize: 28, color: C.tinta2 }}>{meta}</div>

        {/* nota */}
        {e.nota != null && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 36 }}>
            <div style={{ display: "flex", alignItems: "baseline", fontFamily: texto, fontWeight: 600, color: C.vino }}>
              <span style={{ fontSize: 112, lineHeight: 1 }}>{e.nota}</span>
              <span style={{ fontSize: 44, marginLeft: 8, color: C.tinta2 }}>/10</span>
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
              {Array.from({ length: 10 }, (_, i) => (
                <div
                  key={i}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    backgroundColor: i < (e.nota ?? 0) ? C.acento : C.apagado,
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* reseña */}
        {resena && (
          <div
            style={{
              display: "flex",
              marginTop: 40,
              padding: "38px 46px",
              borderRadius: 30,
              backgroundColor: C.papel,
              fontSize: 33,
              lineHeight: 1.5,
              color: C.tinta,
            }}
          >
            “{resena}”
          </div>
        )}

        {/* pie */}
      </div>

      <div style={{ display: "flex", fontSize: 26, color: C.tinta2 }}>{pie}</div>
    </div>,
    {
      width: ANCHO,
      height: ALTO,
      fonts: fonts.length > 0 ? fonts : undefined,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
