import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import { hoy, fechaCorta } from "@/lib/fechas";
import { tamano } from "@/lib/imagenes";
import { getResumenAnual } from "@/lib/resumen";
import { fuente, imagenComoDataUrl } from "@/lib/tarjeta";
import { errorJson } from "../../_util";

/** El año como la cuenta de un restaurante (1080×1920), para mandar a alguien. */

const C = { vino: "#5b1a30", papel: "#fdf7ee", tinta: "#2b1520", suave: "#7a5f66", acento: "#b8375a", linea: "#cdb9b4" };
const DIENTES = 24;
const ANCHO_PAPEL = 864;
/** Los pósters van enteros: el 1 adelante, el 2 y el 3 atrás. De atrás para adelante, porque se dibujan en ese orden. */
const LUGARES = [
  { puesto: 2, ancho: 260, x: 528, y: 104, giro: 8 },
  { puesto: 1, ancho: 260, x: 76, y: 104, giro: -8 },
  { puesto: 0, ancho: 330, x: 267, y: 46, giro: 0 },
];

export async function GET(_req: Request, { params }: { params: { anio: string } }) {
  if (!/^(19|20)\d{2}$/.test(params.anio)) return NextResponse.json({ error: "Año inválido." }, { status: 400 });
  let r: Awaited<ReturnType<typeof getResumenAnual>>;
  try {
    r = await getResumenAnual(Number(params.anio));
  } catch (err) {
    return errorJson(err);
  }
  if (!r) return NextResponse.json({ error: "Todavía no hay suficiente para un resumen." }, { status: 404 });

  const filas: [string, string][] = [
    ["Terminadas", String(r.total)],
    ["Horas", r.horas.toLocaleString("es-AR")],
    ...(r.generos[0] ? [["Sabor", r.generos[0].nombre] as [string, string]] : []),
    ...(r.cara ? [["La cara del año", r.cara.nombre] as [string, string]] : []),
  ];
  const fijo = "Ramyeon Cuenta de Terminadas Horas Sabor La cara del año Lo mejor de la casa Total 0123456789.,·×";
  const datos = [r.nombre, ...r.top.map((t) => t.titulo), ...filas.flat(), r.tipo.nombre, fechaCorta(hoy())].join(" ");
  const ko = `${r.anio}년 결산 라면 또 오세요 ${r.tipo.ko}`;

  const portadas = [...new Set([...r.top.map((t) => t.poster), ...r.posters])].filter((x): x is string => !!x).slice(0, 3);

  const [pedidas, serif, italica, texto, krNegrita] = await Promise.all([
    Promise.all(portadas.map((x) => imagenComoDataUrl(tamano(x, "w500")))),
    fuente("Cormorant Garamond", 700, `${fijo} ${datos}`),
    fuente("Cormorant Garamond", 600, "Ramyeon", true),
    fuente("Noto Serif KR", 500, `${fijo} ${datos} ${ko}`),
    fuente("Noto Serif KR", 700, `${ko}0123456789`),
  ]);
  const fonts = [
    serif && { name: "Cormorant", data: serif, weight: 700 as const, style: "normal" as const },
    italica && { name: "Cormorant", data: italica, weight: 600 as const, style: "italic" as const },
    texto && { name: "NotoKR", data: texto, weight: 500 as const, style: "normal" as const },
    krNegrita && { name: "NotoKR", data: krNegrita, weight: 700 as const, style: "normal" as const },
  ].filter(Boolean) as { name: string; data: ArrayBuffer; weight: 500 | 600 | 700; style: "normal" | "italic" }[];
  const fotos = pedidas.filter((x): x is string => !!x);
  const display = serif ? "Cormorant" : "serif";

  const linea = <div style={{ display: "flex", width: "100%", margin: "26px 0", borderTop: `4px dashed ${C.linea}` }} />;
  const paso = ANCHO_PAPEL / DIENTES;
  const borde = Array.from({ length: DIENTES }, (_, i) => `L${(i + 0.5) * paso} 22 L${(i + 1) * paso} 0`).join(" ");

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: C.vino,
        backgroundImage: "linear-gradient(160deg, #a23a5c 0%, #5b1a30 45%, #35101d 100%)",
        color: C.tinta,
        fontFamily: texto ? "NotoKR" : "sans-serif",
        fontWeight: 500,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: ANCHO_PAPEL, transform: "rotate(-1.6deg)" }}>
        <div style={{ display: "flex", flexDirection: "column", width: ANCHO_PAPEL, backgroundColor: C.papel, borderRadius: "14px 14px 0 0" }}>
          {fotos.length > 0 && (
            <div style={{ display: "flex", position: "relative", width: ANCHO_PAPEL, height: 541 }}>
              {LUGARES.filter((l) => fotos[l.puesto]).map((l) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={l.puesto}
                  src={fotos[l.puesto]}
                  alt=""
                  width={l.ancho}
                  height={l.ancho * 1.5}
                  style={{
                    position: "absolute",
                    left: l.x,
                    top: l.y,
                    borderRadius: 18,
                    objectFit: "cover",
                    transform: `rotate(${l.giro}deg)`,
                    boxShadow: "0 16px 34px rgba(60, 15, 32, 0.38)",
                  }}
                />
              ))}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", padding: "34px 60px 30px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontFamily: display, fontStyle: "italic", fontWeight: 600, fontSize: 46, color: C.acento, lineHeight: 1 }}>Ramyeon</span>
                <span style={{ fontFamily: display, fontWeight: 700, fontSize: r.nombre.length > 12 ? 58 : 76, lineHeight: 1.05, marginTop: 6 }}>
                  {`Cuenta de ${r.nombre}`}
                </span>
              </div>
              <span style={{ fontWeight: 700, fontSize: 34, color: C.suave, marginBottom: 10 }}>{`${r.anio}년 결산`}</span>
            </div>
            {linea}
            {r.top.map((t, i) => (
              <div key={t.id} style={{ display: "flex", alignItems: "baseline", marginBottom: 10 }}>
                <span style={{ display: "flex", width: 46, fontSize: 28, color: C.suave }}>{String(i + 1)}</span>
                <span style={{ display: "flex", flexGrow: 1, fontFamily: display, fontWeight: 700, fontSize: t.titulo.length > 29 ? 38 : 44, lineHeight: 1.15 }}>
                  {t.titulo.length > 38 ? `${t.titulo.slice(0, 36).trimEnd()}...` : t.titulo}
                </span>
                <span style={{ fontWeight: 700, fontSize: 38, color: C.acento, lineHeight: 1 }}>{String(t.nota)}</span>
              </div>
            ))}
            {r.top.length > 0 && linea}
            {filas.map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 31, lineHeight: 1.65 }}>
                <span style={{ color: C.suave }}>{k}</span>
                <span>{v}</span>
              </div>
            ))}
            {linea}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 31, color: C.suave }}>Total</span>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                <span style={{ fontFamily: display, fontWeight: 700, fontSize: 62, lineHeight: 1 }}>{r.tipo.nombre}</span>
                <span style={{ fontWeight: 700, fontSize: 32, color: C.acento, marginTop: 10 }}>{r.tipo.ko}</span>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 34, fontSize: 26, color: C.suave }}>
              <span>{fechaCorta(hoy())}</span>
              {/* "Vuelvan pronto", lo que dicen los restaurantes al despedirte. */}
              <span>또 오세요</span>
            </div>
          </div>
        </div>
        <svg width={ANCHO_PAPEL} height={22} viewBox={`0 0 ${ANCHO_PAPEL} 22`} style={{ marginTop: -2 }}>
          <path d={`M0 0 ${borde} Z`} fill={C.papel} />
        </svg>
      </div>
    </div>,
    { width: 1080, height: 1920, fonts: fonts.length ? fonts : undefined, headers: { "Cache-Control": "private, no-store" } },
  );
}
