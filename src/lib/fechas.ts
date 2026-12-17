const ZONA = "America/Argentina/Buenos_Aires";

/** Fecha de hoy en Argentina, formato YYYY-MM-DD. */
export function hoy(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(new Date());
}

/** Suma días a una fecha YYYY-MM-DD. */
export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function yaSalio(fecha: string | null | undefined, referencia = hoy()): boolean {
  return !!fecha && fecha <= referencia;
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "12 dic 2026" (o "12 dic" si es este año y corto=true). */
export function fechaCorta(fecha: string | null | undefined, corto = false): string {
  if (!fecha) return "";
  const [y, m, d] = fecha.split("-").map(Number);
  if (!y || !m || !d) return fecha;
  const base = `${d} ${MESES[m - 1]}`;
  if (corto && String(y) === hoy().slice(0, 4)) return base;
  return `${base} ${y}`;
}

/** 8.4 → "8,4" (formato argentino). */
export function decimal(n: number): string {
  return n.toLocaleString("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function anio(fecha: string | null | undefined): string {
  return fecha ? fecha.slice(0, 4) : "";
}

/** Días entre hoy y una fecha futura (0 = hoy). */
export function diasHasta(fecha: string): number {
  const a = new Date(`${hoy()}T12:00:00Z`).getTime();
  const b = new Date(`${fecha}T12:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

/** Fecha pasada en lenguaje natural: "hoy", "ayer", "el viernes", "el 12 dic". */
export function cuandoFue(fecha: string): string {
  const d = -diasHasta(fecha);
  if (d <= 0) return "hoy";
  if (d === 1) return "ayer";
  if (d < 7) return `el ${DIAS[new Date(`${fecha}T12:00:00Z`).getUTCDay()]}`;
  return `el ${fechaCorta(fecha, true)}`;
}

/** "Hoy", "Mañana" o "Jueves 18". */
export function nombreDia(fecha: string): string {
  const d = diasHasta(fecha);
  if (d === 0) return "Hoy";
  if (d === 1) return "Mañana";
  const dia = DIAS[new Date(`${fecha}T12:00:00Z`).getUTCDay()];
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${Number(fecha.slice(8, 10))}`;
}

/** Día (YYYY-MM-DD, hora de Argentina) de una fecha ISO. */
export function diaArgentina(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(new Date(iso));
}
