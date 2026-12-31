import type { ResumenAnual } from "./resumen";
import { fechaCorta, hoy } from "./fechas";

/* Los modelos de imagen para compartir el año (1080×1920). Los dibuja el generador de `next/og`. */

export const MODELOS = ["ticket", "fotos", "pasaje"] as const;
export type Modelo = (typeof MODELOS)[number];
export const esModelo = (x: string): x is Modelo => (MODELOS as readonly string[]).includes(x);

type Top = ResumenAnual["series5"];
type Titulo = Top[number];

export const DISPLAY = "Cormorant, NotoKR, serif";
export const TEXTO = "NotoKR, sans-serif";
export const SANS = "Inter, NotoKR, sans-serif";

/** Todo lo que escriben los modelos además de los datos: las fuentes se piden solo con estas letras. */
export const TEXTO_FIJO =
  "Ramyeon Cuenta de Series Películas Terminadas horas Horas Sabor La cara del año Total historias Air Sillón Seúl SOF ICN Pasajero Vuelo Duración Clase Escalas RY 0123456789.,·:/ h";
export const TEXTO_COREANO = "년 결산 또 오세요 라면 인생네컷 탑승권 서울";

export const corto = (t: string, max: number) => (t.length > max ? `${t.slice(0, max - 2).trimEnd()}...` : t);
export const num = (x: number) => x.toLocaleString("es-AR");

/** Si vi de las dos, tres y tres; si no, hasta cinco de lo que haya. */
function grupos(r: ResumenAnual): { nombre: string; top: Top }[] {
  const n = r.series5.length && r.pelis5.length ? 3 : 5;
  return [
    { nombre: "Series", top: r.series5.slice(0, n) },
    { nombre: "Películas", top: r.pelis5.slice(0, n) },
  ].filter((g) => g.top.length > 0);
}

/** Los pósters que usa cada modelo, en el orden en que los dibuja. */
export function portadas(r: ResumenAnual, modelo: Modelo): string[] {
  const mejores = (ts: (Titulo | undefined)[]) => ts.filter((t): t is Titulo => !!t).sort((a, b) => b.nota - a.nota);
  const urls = (ts: Titulo[], n: number) =>
    [...new Set([...ts.map((t) => t.poster), ...r.posters])].filter((x): x is string => !!x).slice(0, n);
  const [s1, s2, ...ss] = r.series5;
  const [p1, p2, ...ps] = r.pelis5;
  if (modelo === "ticket") return urls([...mejores([s1, p1]), ...mejores([s2, p2])], 3);
  if (modelo === "fotos") return urls([s1, p1, s2, p2, ...ss, ...ps].filter((t): t is Titulo => !!t), 4);
  return grupos(r).map((g) => g.top[0].poster ?? "");
}

export function dibujar(modelo: Modelo, r: ResumenAnual, fotos: (string | null)[]) {
  const hay = fotos.filter((x): x is string => !!x);
  if (modelo === "fotos") return <Fotos r={r} fotos={hay} />;
  if (modelo === "pasaje") return <Pasaje r={r} fotos={fotos} />;
  return <Ticket r={r} fotos={hay} />;
}

export function Hoja({ fondo, children }: { fondo: string; children: React.ReactNode }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", backgroundImage: fondo }}>
      {children}
    </div>
  );
}

/* eslint-disable @next/next/no-img-element */

/* ---------------------------------------------- la cuenta de un restaurante */

const T = { papel: "#fdf7ee", tinta: "#2b1520", suave: "#7a5f66", acento: "#b8375a", linea: "#cdb9b4" };
const PAPEL = 864;
const DIENTES = 24;
/** El 1 adelante, el 2 y el 3 atrás. De atrás para adelante, porque se dibujan en ese orden. */
const LUGARES = [
  { puesto: 2, ancho: 232, x: 526, y: 96, giro: 8 },
  { puesto: 1, ancho: 232, x: 106, y: 96, giro: -8 },
  { puesto: 0, ancho: 296, x: 284, y: 40, giro: 0 },
];

function Ticket({ r, fotos }: { r: ResumenAnual; fotos: string[] }) {
  const gs = grupos(r);
  const filas: [string, string][] = [
    ["Terminadas", num(r.total)],
    ["Horas", num(r.horas)],
    ...(r.generos[0] ? [["Sabor", r.generos[0].nombre] as [string, string]] : []),
    ...(r.cara ? [["La cara del año", r.cara.nombre] as [string, string]] : []),
  ];
  const linea = <div style={{ display: "flex", width: "100%", margin: "20px 0", borderTop: `4px dashed ${T.linea}` }} />;
  const paso = PAPEL / DIENTES;
  const borde = Array.from({ length: DIENTES }, (_, i) => `L${(i + 0.5) * paso} 22 L${(i + 1) * paso} 0`).join(" ");
  return (
    <Hoja fondo="linear-gradient(160deg, #a23a5c 0%, #5b1a30 45%, #35101d 100%)">
      <div style={{ display: "flex", flexDirection: "column", width: PAPEL, transform: "rotate(-1.6deg)", color: T.tinta, fontFamily: TEXTO, fontWeight: 500 }}>
        <div style={{ display: "flex", flexDirection: "column", width: PAPEL, backgroundColor: T.papel, borderRadius: "14px 14px 0 0" }}>
          {fotos.length > 0 && (
            <div style={{ display: "flex", position: "relative", width: PAPEL, height: 484 }}>
              {LUGARES.filter((l) => fotos[l.puesto]).map((l) => (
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
          <div style={{ display: "flex", flexDirection: "column", padding: "28px 60px 24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontFamily: DISPLAY, fontStyle: "italic", fontWeight: 600, fontSize: 44, color: T.acento, lineHeight: 1 }}>Ramyeon</span>
                <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: r.nombre.length > 12 ? 44 : r.nombre.length > 8 ? 52 : 72, lineHeight: 1.05, marginTop: 4 }}>
                  {`Cuenta de ${corto(r.nombre, 16)}`}
                </span>
              </div>
              <span style={{ fontWeight: 700, fontSize: 34, color: T.suave, marginBottom: 10, flexShrink: 0 }}>{`${r.anio}년 결산`}</span>
            </div>
            {gs.map((g) => (
              <div key={g.nombre} style={{ display: "flex", flexDirection: "column" }}>
                {linea}
                <span style={{ fontWeight: 700, fontSize: 28, color: T.acento, marginBottom: 8 }}>{g.nombre}</span>
                {g.top.map((t, i) => (
                  <div key={t.id} style={{ display: "flex", alignItems: "baseline", marginBottom: 6 }}>
                    <span style={{ display: "flex", width: 46, fontSize: 28, color: T.suave }}>{String(i + 1)}</span>
                    <span style={{ display: "flex", flexGrow: 1, fontFamily: DISPLAY, fontWeight: 700, fontSize: t.titulo.length > 29 ? 38 : 44, lineHeight: 1.12 }}>
                      {corto(t.titulo, 38)}
                    </span>
                    <span style={{ fontWeight: 700, fontSize: 36, color: T.acento, lineHeight: 1 }}>{String(t.nota)}</span>
                  </div>
                ))}
              </div>
            ))}
            {linea}
            {filas.map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 30, lineHeight: 1.5 }}>
                <span style={{ color: T.suave }}>{k}</span>
                <span>{v}</span>
              </div>
            ))}
            {linea}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 30, color: T.suave }}>Total</span>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 60, lineHeight: 1 }}>{r.tipo.nombre}</span>
                <span style={{ fontWeight: 700, fontSize: 30, color: T.acento, marginTop: 8 }}>{r.tipo.ko}</span>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 22, fontSize: 26, color: T.suave }}>
              <span>{fechaCorta(hoy())}</span>
              {/* "Vuelvan pronto", lo que dicen los restaurantes al despedirte. */}
              <span>또 오세요</span>
            </div>
          </div>
        </div>
        <svg width={PAPEL} height={22} viewBox={`0 0 ${PAPEL} 22`} style={{ marginTop: -2 }}>
          <path d={`M0 0 ${borde} Z`} fill={T.papel} />
        </svg>
      </div>
    </Hoja>
  );
}

/* ------------------------------ las cuatro fotos de una cabina (인생네컷) */

const F = { marco: "#f7a9ba", tinta: "#4c1226", acento: "#a81f48" };

function Fotos({ r, fotos }: { r: ResumenAnual; fotos: string[] }) {
  const cuatro = fotos.length >= 4;
  const ancho = fotos.length === 1 ? 560 : 388;
  // Con menos de cuatro van en una fila, no con un hueco.
  const visibles = cuatro ? fotos.slice(0, 4) : fotos.slice(0, 2);
  const [s, p] = [r.series5.slice(0, 2), r.pelis5.slice(0, 2)];
  const porColumna = cuatro && s.length === 2 && p.length === 2 && [...s, ...p].every((t) => t.poster);
  return (
    <Hoja fondo="linear-gradient(160deg, #1f6f5f 0%, #12493f 55%, #0b2f29 100%)">
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: 872,
          padding: "36px 36px 40px",
          backgroundColor: F.marco,
          borderRadius: 10,
          color: F.tinta,
          fontFamily: TEXTO,
          fontWeight: 500,
          transform: "rotate(1.8deg)",
          boxShadow: "0 40px 80px rgba(3, 22, 18, 0.5)",
        }}
      >
        {porColumna && (
          <div style={{ display: "flex", gap: 24, marginBottom: 16, fontFamily: DISPLAY, fontWeight: 700, fontSize: 44, lineHeight: 1 }}>
            <span style={{ width: 388 }}>Series</span>
            <span style={{ width: 388 }}>Películas</span>
          </div>
        )}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 24 }}>
          {visibles.map((f, i) => (
            <img key={i} src={f} alt="" width={ancho} height={ancho * 1.5} style={{ objectFit: "cover", borderRadius: 4 }} />
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 34 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: r.nombre.length > 9 ? 62 : 104, lineHeight: 0.9 }}>{corto(r.nombre, 18)}</span>
            <span style={{ fontSize: 32, marginTop: 18 }}>{`${num(r.total)} historias, ${num(r.horas)} horas`}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flexShrink: 0 }}>
            <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 104, lineHeight: 0.9, color: F.acento }}>{String(r.anio)}</span>
            <span style={{ fontWeight: 700, fontSize: 32, marginTop: 18 }}>{r.tipo.ko}</span>
          </div>
        </div>
      </div>
    </Hoja>
  );
}

/* -------------------------------------------------- un pasaje a Seúl */

const P = { papel: "#fffaf0", tinta: "#161d3f", suave: "#626a8c", acento: "#e2552b", linea: "#c9cde0" };

function Dato({ k, v, ancho }: { k: string; v: string; ancho: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: ancho }}>
      <span style={{ fontSize: 24, color: P.suave }}>{k}</span>
      <span style={{ fontWeight: 700, fontSize: v.length > 15 ? 32 : 40, lineHeight: 1.25 }}>{v}</span>
    </div>
  );
}

function Pasaje({ r, fotos }: { r: ResumenAnual; fotos: (string | null)[] }) {
  const gs = grupos(r);
  const columna = gs.length > 1 ? 372 : 768;
  // Un código de barras de adorno: siempre el mismo para el mismo año.
  const barras = Array.from({ length: 58 }, (_, i) => 3 + ((i * 7 + r.total * 3 + r.horas + i * i) % 4) * 3);
  return (
    <Hoja fondo="linear-gradient(170deg, #ffb35c 0%, #f0713c 50%, #b93a2b 100%)">
      <div style={{ display: "flex", flexDirection: "column", width: 896, color: P.tinta, fontFamily: SANS, fontWeight: 500 }}>
        <div style={{ display: "flex", flexDirection: "column", backgroundColor: P.papel, borderRadius: 44, overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "30px 64px", backgroundColor: P.tinta, color: P.papel }}>
            <span style={{ fontFamily: DISPLAY, fontStyle: "italic", fontWeight: 600, fontSize: 52, lineHeight: 1 }}>Ramyeon Air</span>
            <span style={{ fontFamily: TEXTO, fontWeight: 700, fontSize: 36 }}>탑승권</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "40px 64px 0" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontWeight: 700, fontSize: 136, lineHeight: 1, letterSpacing: "-0.05em" }}>SOF</span>
              <span style={{ fontSize: 32, color: P.suave }}>Sillón</span>
            </div>
            <svg width={150} height={150} viewBox="0 0 24 24">
              <path
                transform="rotate(90 12 12)"
                fill={P.acento}
                d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"
              />
            </svg>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <span style={{ fontWeight: 700, fontSize: 136, lineHeight: 1, letterSpacing: "-0.05em" }}>ICN</span>
              <span style={{ fontSize: 32, color: P.suave }}>Seúl 서울</span>
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", rowGap: 22, padding: "36px 64px 44px" }}>
            <Dato k="Pasajero" v={corto(r.nombre, 20)} ancho={420} />
            <Dato k="Vuelo" v={`RY ${r.anio}`} ancho={340} />
            <Dato k="Clase" v={r.tipo.nombre} ancho={420} />
            <Dato k="Duración" v={`${num(r.horas)} h`} ancho={340} />
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", backgroundColor: P.papel, borderRadius: 44 }}>
          <div style={{ display: "flex", margin: "0 44px", borderTop: `5px dashed ${P.linea}` }} />
          <div style={{ display: "flex", justifyContent: "space-between", padding: "34px 64px 0" }}>
            {gs.map((g, i) => (
              <div key={g.nombre} style={{ display: "flex", flexDirection: "column", width: columna }}>
                <span style={{ fontWeight: 700, fontSize: 34, color: P.acento, marginBottom: 18 }}>{g.nombre}</span>
                {fotos[i] && (
                  <img src={fotos[i]!} alt="" width={232} height={348} style={{ objectFit: "cover", borderRadius: 18, marginBottom: 20 }} />
                )}
                {g.top.map((t, j) => (
                  <div key={t.id} style={{ display: "flex", marginBottom: 12, fontSize: 30, lineHeight: 1.22 }}>
                    <span style={{ display: "flex", width: 34, color: P.suave }}>{String(j + 1)}</span>
                    <span style={{ display: "flex", width: columna - 34, fontWeight: j === 0 ? 700 : 500 }}>{corto(t.titulo, gs.length > 1 ? 36 : 44)}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", height: 92, margin: "26px 64px 44px" }}>
            {barras.map((b, i) => (
              <div key={i} style={{ width: b, height: 92, backgroundColor: P.tinta }} />
            ))}
          </div>
        </div>
      </div>
    </Hoja>
  );
}
