/** Íconos de línea (24×24, trazo 1.8) y decoraciones del tema. */

type P = { className?: string };

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export const IconoBrujula = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m15.5 8.5-2 5-5 2 2-5z" />
  </svg>
);
export const IconoMarcador = (p: P) => (
  <svg {...base} {...p}>
    <path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" />
  </svg>
);
export const IconoBarras = (p: P) => (
  <svg {...base} {...p}>
    <path d="M5 20v-6M10 20V9M15 20V4M20 20v-9" />
  </svg>
);
export const IconoPersona = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6" />
  </svg>
);
export const IconoAmigos = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="9" cy="8.5" r="3.5" />
    <path d="M2.5 19.5c.6-3.4 3-5 6.5-5s5.9 1.6 6.5 5M16 5.3a3.3 3.3 0 0 1 0 6.4M18.2 14.8c1.9.7 3 2.2 3.3 4.7" />
  </svg>
);
export const IconoPlay = (p: P) => (
  <svg {...base} {...p}>
    <path d="M7 4.5v15l12-7.5z" />
  </svg>
);
export const IconoCheck = (p: P) => (
  <svg {...base} {...p}>
    <path d="m4.5 12.5 5 5 10-11" />
  </svg>
);
export const IconoX = (p: P) => (
  <svg {...base} {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const IconoMas = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IconoBuscar = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </svg>
);
export const IconoVolver = (p: P) => (
  <svg {...base} {...p}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);
export const IconoCompartir = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 15V3.5M8 7.5l4-4 4 4M5.5 11v9h13v-9" />
  </svg>
);
export const IconoCampana = (p: P) => (
  <svg {...base} {...p}>
    <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0" />
  </svg>
);
export const IconoFlecha = (p: P) => (
  <svg {...base} {...p}>
    <path d="m9 5 7 7-7 7" />
  </svg>
);
export const IconoCaret = (p: P) => (
  <svg {...base} {...p}>
    <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />
  </svg>
);
export const IconoClaqueta = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3.5 9.5h17v10h-17zM3.5 9.5l1-4.5 16 3.5-.5 1M8 5.8l2.5 3.7M13 6.9l2.5 3.6" />
  </svg>
);
export const IconoReloj = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3.5 2" />
  </svg>
);
export const IconoCalendario = (p: P) => (
  <svg {...base} {...p}>
    <rect x="3.5" y="5" width="17" height="15" rx="2" />
    <path d="M3.5 9.5h17M8 3v4M16 3v4" />
    <path d="m9.5 14.5 1.8 1.8 3.4-3.6" />
  </svg>
);
/** Destello: "las que prometen". */
export const IconoChispa = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 3.5c.6 4.3 2.9 6.6 7.2 7.2-4.3.6-6.6 2.9-7.2 7.2-.6-4.3-2.9-6.6-7.2-7.2 4.3-.6 6.6-2.9 7.2-7.2zM18.5 16.5c.2 1.4.9 2.1 2.3 2.3-1.4.2-2.1.9-2.3 2.3-.2-1.4-.9-2.1-2.3-2.3 1.4-.2 2.1-.9 2.3-2.3z" />
  </svg>
);
/** Tres líneas con perillas: abre todos los filtros. */
export const IconoFiltros = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="12" r="2" />
    <circle cx="17" cy="17" r="2" />
  </svg>
);
export const IconoFlechaAbajo = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 5v14M6.5 13.5 12 19l5.5-5.5" />
  </svg>
);
/** Calendario con campanita (Esta semana vacía). */
export const IconoCalendarioAviso = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12.5 20H5.5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v4.5M3.5 9.5h17M8 3v4M16 3v4" />
    <path d="M15 20.2v-2.6a2.5 2.5 0 0 1 5 0v2.6l.8.8h-6.6zM16.8 22.4h1.4" />
  </svg>
);
export const IconoEstrella = (p: P) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
    <path
      fill="currentColor"
      d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"
    />
  </svg>
);

/** Bowl de ramyeon con palillos (marca). */
export const IconoBowl = (p: P) => (
  <svg viewBox="0 0 40 32" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden {...p}>
    <path d="M4 16h32c0 7-6.5 12-16 12S4 23 4 16z" />
    <path d="M14 28.5h12" />
    <path d="M9 16c1.5-2.5 3-2.5 4.5 0s3 2.5 4.5 0 3-2.5 4.5 0 3 2.5 4.5 0 3-2.5 4.5 0" />
    <path d="M22 12 36 2M25 13 38 5" />
  </svg>
);

/** Rama de cerezo para las esquinas. */
export function RamaCerezo({ className }: P) {
  const flor = (x: number, y: number, r: number, rot = 0, o = 1) => (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={o}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy={-r * 0.55} rx={r * 0.42} ry={r * 0.6} transform={`rotate(${a})`} fill="#f2b8c3" />
      ))}
      <circle r={r * 0.22} fill="#d9667f" />
    </g>
  );
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      <path d="M160 6C128 12 110 26 92 46S58 72 30 78" stroke="#6e4a4f" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M118 22c-6 10-6 20-2 30M92 46c8 4 18 4 26 0M60 66c-2 8 0 16 6 22" stroke="#6e4a4f" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      {flor(126, 16, 11, 10)}
      {flor(104, 34, 9, 40, 0.95)}
      {flor(116, 54, 8, 5, 0.9)}
      {flor(82, 52, 10, 70)}
      {flor(120, 46, 6, 20, 0.8)}
      {flor(62, 68, 8, 30, 0.9)}
      {flor(68, 90, 7, 50, 0.85)}
      {flor(38, 76, 7, 15, 0.8)}
      {flor(146, 12, 8, 60, 0.85)}
      <ellipse cx="44" cy="102" rx="3" ry="4.5" fill="#f2b8c3" transform="rotate(30 44 102)" opacity=".8" />
      <ellipse cx="96" cy="84" rx="2.6" ry="4" fill="#f2b8c3" transform="rotate(-20 96 84)" opacity=".7" />
      <ellipse cx="18" cy="96" rx="2.4" ry="3.6" fill="#f2b8c3" transform="rotate(60 18 96)" opacity=".6" />
    </svg>
  );
}

/** Silueta de Seúl con la Torre Namsan, para el encabezado de estadísticas. */
export function SkylineSeul({ className }: P) {
  return (
    <svg viewBox="0 0 220 90" className={className} aria-hidden="true" preserveAspectRatio="xMaxYMax meet">
      <defs>
        <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--rosa)", stopOpacity: 0 }} />
          <stop offset="1" style={{ stopColor: "var(--rosa)", stopOpacity: 0.4 }} />
        </linearGradient>
      </defs>
      <path d="M0 90V70c30-6 50-22 80-28s48 2 70-8 46-18 70-10v66z" fill="url(#cielo)" />
      <path d="M60 90V64c24-4 40-16 62-20s40 0 54-6 30-10 44-4v56z" fill="#b98790" opacity=".35" />
      <g fill="#7b5560" opacity=".55">
        <rect x="147" y="18" width="3" height="28" />
        <rect x="143" y="28" width="11" height="4" rx="2" />
        <rect x="145.5" y="8" width="1.4" height="11" />
        <path d="M140 46h17l4 6h-25z" />
      </g>
      <g fill="#a3757f" opacity=".45">
        <rect x="20" y="72" width="8" height="18" />
        <rect x="32" y="66" width="10" height="24" />
        <rect x="46" y="74" width="7" height="16" />
        <rect x="182" y="70" width="9" height="20" />
        <rect x="195" y="64" width="8" height="26" />
        <rect x="206" y="72" width="10" height="18" />
      </g>
    </svg>
  );
}

export const IconoEstrellaLinea = (p: P) => (
  <svg {...base} {...p}>
    <path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" />
  </svg>
);
