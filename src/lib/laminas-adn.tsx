import type { Adn } from "./adn";
import { decimal } from "./fechas";
import { helice } from "./helice";
import { DISPLAY, Hoja, SANS, TEXTO, corto, num } from "./laminas";

/* Las imágenes para compartir Tu ADN (1080×1920). El de solo series o solo películas usa el paquete. */

export const MODELOS_ADN = ["helice", "paquete", "afiche"] as const;
export type ModeloAdn = (typeof MODELOS_ADN)[number];
export const esModeloAdn = (x: string): x is ModeloAdn => (MODELOS_ADN as readonly string[]).includes(x);

export const TEXTO_ADN =
  "El ADN de Ramyeon Sabor series películas historias horas en Información nutricional Porción 1 Puede contener trazas de lágrimas. Listo en 4 minutos. Una vida protagonizada por basada hechos reales Con y promedio capítulos 0123456789%.,: ";
export const COREANO_ADN = "라면 유전자 맛";

export const portadasAdn = (a: Adn, modelo: ModeloAdn) => a.posters.slice(0, modelo === "helice" ? 5 : modelo === "paquete" ? 3 : 6);

export function dibujarAdn(modelo: ModeloAdn, a: Adn, fotos: string[]) {
  if (modelo === "helice") return <Helice a={a} fotos={fotos} />;
  if (modelo === "afiche") return <Afiche a={a} fotos={fotos} />;
  return <Paquete a={a} fotos={fotos} />;
}

const cosas = (a: Adn) => (a.media === "tv" ? "series" : a.media === "movie" ? "películas" : "historias");

/* eslint-disable @next/next/no-img-element */

/* --------------------------------------------------- la hélice de fideos */

const ALTO = 1400;
const HE = helice(300, 190, 560, ALTO);

function Helice({ a, fotos }: { a: Adn; fotos: string[] }) {
  return (
    <Hoja fondo="linear-gradient(170deg, #26316a 0%, #161d3f 50%, #0d1229 100%)">
      <div style={{ display: "flex", flexDirection: "column", width: 1080, height: 1920, padding: "80px 0 74px", color: "#fbeed3", fontFamily: SANS, fontWeight: 500 }}>
        <span style={{ paddingLeft: 72, fontFamily: DISPLAY, fontWeight: 700, fontSize: a.nombre.length > 12 ? 62 : 84, lineHeight: 1, color: "#ffc65c" }}>
          {`El ADN de ${corto(a.nombre, 18)}`}
        </span>
        <div style={{ display: "flex", position: "relative", width: 1080, height: ALTO, marginTop: 30 }}>
          <svg width={600} height={ALTO} viewBox={`0 0 600 ${ALTO}`} style={{ position: "absolute", left: 0, top: 0 }}>
            {HE.peldanos.map((p) => (
              <line key={p.y} x1={p.x1} x2={p.x2} y1={p.y} y2={p.y} stroke="#b07f38" strokeWidth={10} strokeLinecap="round" />
            ))}
            {[HE.b, HE.a, HE.adelante].flatMap((d, i) => [
              <path key={`${i}b`} d={d} fill="none" stroke="#192145" strokeWidth={48} strokeLinejoin="round" />,
              <path key={`${i}f`} d={d} fill="none" stroke="#ffc65c" strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />,
              <path key={`${i}l`} d={d} fill="none" stroke="#ffe6ad" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />,
            ])}
          </svg>
          {fotos.length > 0 &&
            HE.puntas.map((p, i) => (
              <img
                key={p.y}
                src={fotos[i % fotos.length]}
                alt=""
                width={140}
                height={210}
                style={{ position: "absolute", left: 230, top: p.y - 105, borderRadius: 14, objectFit: "cover" }}
              />
            ))}
          <div style={{ position: "absolute", left: 620, top: 10, width: 400, height: ALTO - 20, display: "flex", flexDirection: "column", justifyContent: "space-around" }}>
            {a.genes.map((g, i) => (
              <div key={g.nombre} style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontWeight: 700, fontSize: i ? 112 : 184, lineHeight: 0.95, letterSpacing: "-0.05em", color: i ? "#fbeed3" : "#ffc65c" }}>{`${g.pct}%`}</span>
                <span style={{ fontSize: i ? 40 : 52, marginTop: 6 }}>{g.nombre}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", flexGrow: 1, justifyContent: "space-between", alignItems: "flex-end", padding: "0 72px" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: a.tipo.nombre.length > 18 ? 64 : 84, lineHeight: 1 }}>{a.tipo.nombre}</span>
            <span style={{ fontFamily: TEXTO, fontWeight: 700, fontSize: 38, marginTop: 14, color: "#ffc65c" }}>{a.tipo.ko}</span>
          </div>
          <span style={{ fontFamily: DISPLAY, fontStyle: "italic", fontWeight: 600, fontSize: 46 }}>Ramyeon</span>
        </div>
      </div>
    </Hoja>
  );
}

/* ------------------------------------------------- el paquete de ramyeon */

const P = { rojo: "#d5281e", tinta: "#2b1520", crema: "#fff6e2", oro: "#ffc65c" };
const ANCHO = 880;

/** El borde plegado y dentado de arriba y de abajo. */
function Pliegue({ abajo }: { abajo?: boolean }) {
  const d = 40;
  const w = ANCHO / d;
  const y = (v: number) => (abajo ? 64 - v : v);
  const dientes = Array.from({ length: d }, (_, i) => `L${(i + 0.5) * w} ${y(0)} L${(i + 1) * w} ${y(14)}`).join(" ");
  return (
    <svg width={ANCHO} height={64} viewBox={`0 0 ${ANCHO} 64`} style={abajo ? { marginTop: -1 } : { marginBottom: -1 }}>
      <path d={`M0 ${y(64)} L0 ${y(14)} ${dientes} L${ANCHO} ${y(64)} Z`} fill="#b51d15" />
      {Array.from({ length: 43 }, (_, i) => (
        <line key={i} x1={14 + i * 20} x2={14 + i * 20} y1={y(22)} y2={y(58)} stroke="#8f140d" strokeWidth={4} />
      ))}
    </svg>
  );
}

function Paquete({ a, fotos }: { a: Adn; fotos: string[] }) {
  const lugares = [
    { i: 2, w: 214, x: 512, y: 62, giro: 9 },
    { i: 1, w: 214, x: 154, y: 62, giro: -9 },
    { i: 0, w: 262, x: 309, y: 14, giro: 0 },
  ];
  return (
    <Hoja fondo="linear-gradient(170deg, #ffe3a3 0%, #f8c65a 55%, #ee9a3a 100%)">
      <div style={{ display: "flex", flexDirection: "column", width: ANCHO, transform: "rotate(-1.4deg)", fontFamily: SANS, fontWeight: 500 }}>
        <Pliegue />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: ANCHO,
            padding: "30px 48px 44px",
            color: P.crema,
            backgroundImage: "linear-gradient(90deg, #b51d15 0%, #d5281e 9%, #e8392c 40%, #d5281e 90%, #a81a12 100%)",
          }}
        >
          <div style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontFamily: DISPLAY, fontStyle: "italic", fontWeight: 600, fontSize: 62, lineHeight: 1 }}>Ramyeon</span>
            <span style={{ fontFamily: TEXTO, fontWeight: 700, fontSize: 54, lineHeight: 1, color: P.oro }}>라면</span>
          </div>
          <span style={{ marginTop: 26, fontSize: 38 }}>{a.media ? `Sabor ${corto(a.nombre, 18)}, ${cosas(a)}` : `Sabor ${corto(a.nombre, 20)}`}</span>
          <span style={{ marginTop: 4, fontFamily: DISPLAY, fontWeight: 700, fontSize: a.tipo.nombre.length > 18 ? 72 : a.tipo.nombre.length > 14 ? 92 : a.tipo.nombre.length > 12 ? 112 : 132, lineHeight: 1, color: P.oro, whiteSpace: "nowrap" }}>
            {a.tipo.nombre}
          </span>
          <span style={{ marginTop: 14, fontFamily: TEXTO, fontWeight: 700, fontSize: 46 }}>{a.tipo.ko}</span>
          <div style={{ display: "flex", position: "relative", width: ANCHO, height: 596, marginTop: 20 }}>
            {lugares
              .filter((l) => fotos[l.i])
              .map((l) => (
                <img
                  key={l.i}
                  src={fotos[l.i]}
                  alt=""
                  width={l.w}
                  height={l.w * 1.5}
                  style={{ position: "absolute", left: l.x, top: l.y, borderRadius: 16, objectFit: "cover", transform: `rotate(${l.giro}deg)`, boxShadow: "0 16px 32px rgba(70, 5, 0, 0.5)" }}
                />
              ))}
            {/* El tazón va debajo de los pósters, sin taparlos. */}
            <svg width={620} height={176} viewBox="0 0 620 176" style={{ position: "absolute", left: 130, top: 420 }}>
              <path d="M24 40 C40 4 86 4 104 34 C122 2 170 2 188 34 C206 2 254 2 272 34 C290 2 338 2 356 34 C374 2 422 2 440 34 C458 2 506 2 520 34 C538 4 584 8 596 40 Z" fill={P.oro} />
              <path d="M0 38 H620 C614 110 540 160 452 176 H168 C80 160 6 110 0 38 Z" fill={P.tinta} />
              <path d="M18 62 H602 C600 70 597 78 593 86 H27 C23 78 20 70 18 62 Z" fill={P.crema} />
            </svg>
          </div>
          <div style={{ display: "flex", flexDirection: "column", width: "100%", marginTop: 34, padding: "18px 26px 16px", backgroundColor: "#fffaf0", color: P.tinta, border: `6px solid ${P.tinta}` }}>
            <span style={{ fontWeight: 700, fontSize: 50, lineHeight: 1.05, letterSpacing: "-0.04em" }}>Información nutricional</span>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 25, marginTop: 4, paddingBottom: 8, borderBottom: `10px solid ${P.tinta}` }}>
              <span>{`${num(a.total)} ${cosas(a)}`}</span>
              <span>{`${num(a.horas)} horas`}</span>
            </div>
            {a.genes.map((g, i) => (
              <div
                key={g.nombre}
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 700, fontSize: i ? 32 : 42, lineHeight: 1.36, borderBottom: `3px solid ${P.tinta}` }}
              >
                <span>{g.nombre}</span>
                <span style={{ color: i ? P.tinta : P.rojo }}>{`${g.pct}%`}</span>
              </div>
            ))}
            <span style={{ fontSize: 24, marginTop: 10 }}>Puede contener trazas de lágrimas.</span>
          </div>
        </div>
        <Pliegue abajo />
      </div>
    </Hoja>
  );
}

/* --------------------------------------------- el afiche de mi película */

function Afiche({ a, fotos }: { a: Adn; fotos: string[] }) {
  const letras = [...a.tipo.ko.replace(/ /g, "")];
  const alto = Math.min(230, Math.floor(1170 / letras.length));
  const foto = (f: string, w: number) => <img key={f.slice(-40)} src={f} alt="" width={w} height={w * 1.5} style={{ objectFit: "cover", borderRadius: 6 }} />;
  const creditos = [
    a.caras.length > 0 && `Con ${a.caras.map((c) => c.nombre).join(", ")}`,
    `Una vida basada en ${num(a.total)} historias y ${num(a.horas)} horas`,
    a.notas && `Promedio ${decimal(a.notas.promedio)}`,
  ].filter(Boolean) as string[];
  return (
    <Hoja fondo="linear-gradient(180deg, #f8ead2 0%, #f3dcc0 100%)">
      <div style={{ display: "flex", flexDirection: "column", width: 1080, height: 1920, padding: "84px 72px 74px", color: "#2b1520", fontFamily: TEXTO, fontWeight: 500 }}>
        <div style={{ display: "flex", width: "100%", height: 1170, justifyContent: "space-between" }}>
          {/* El título en vertical, como en los afiches coreanos. */}
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-start", width: 260 }}>
            {letras.map((l, i) => (
              <span key={i} style={{ fontWeight: 700, fontSize: alto * 0.94, lineHeight: `${alto}px`, height: alto, color: "#c3271d" }}>
                {l}
              </span>
            ))}
          </div>
          {/* Uno grande y cinco chicos, todos enteros. Si no alcanzan, solo el grande. */}
          <div style={{ display: "flex", flexDirection: "column", width: 640, gap: 20 }}>
            <div style={{ display: "flex", gap: 20 }}>
              {fotos[0] && foto(fotos[0], fotos.length < 6 ? 640 : 420)}
              {fotos.length >= 6 && <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>{fotos.slice(1, 3).map((f) => foto(f, 200))}</div>}
            </div>
            {fotos.length >= 6 && <div style={{ display: "flex", gap: 20 }}>{fotos.slice(3, 6).map((f) => foto(f, 200))}</div>}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "flex-end" }}>
          <span style={{ fontSize: 38 }}>{`${corto(a.nombre, 24)} en`}</span>
          <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: a.tipo.nombre.length > 18 ? 92 : a.tipo.nombre.length > 14 ? 116 : 148, lineHeight: 0.98 }}>{a.tipo.nombre}</span>
          <span style={{ fontSize: 36, marginTop: 20 }}>{a.tipo.frase}</span>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 40, paddingTop: 26, borderTop: "3px solid #2b1520", fontSize: 28, lineHeight: 1.5 }}>
            {creditos.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
          <span style={{ marginTop: 26, fontFamily: DISPLAY, fontStyle: "italic", fontWeight: 600, fontSize: 46, color: "#c3271d" }}>Ramyeon</span>
        </div>
      </div>
    </Hoja>
  );
}
