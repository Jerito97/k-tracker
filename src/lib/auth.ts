/**
 * Candado simple: una sola contraseña (ILGI_PASSWORD). Al entrarla se guarda en
 * una cookie un hash de la contraseña, que el middleware compara en cada pedido.
 * Funciona tanto en el middleware (edge) como en las rutas (node).
 */

export const COOKIE = "ilgi_sesion";
export const UN_ANIO = 60 * 60 * 24 * 365;

export async function tokenPara(password: string): Promise<string> {
  const data = new TextEncoder().encode(`ilgi:v1:${password}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function passwordConfigurada(): string | null {
  return process.env.ILGI_PASSWORD || null;
}

/** Comparación en tiempo constante. */
export function iguales(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
