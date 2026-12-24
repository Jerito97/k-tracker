/** Pide algo a la API y devuelve la respuesta, o falla con un mensaje para mostrar. */
export async function mandar<T>(url: string, body: unknown = {}, method = "POST"): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "No se pudo. Probá de nuevo.");
  return data as T;
}

export const CLAVE_AMIGOS = "ramyeon-amigos";

/**
 * Al entrar o salir, borra lo que este teléfono tenía guardado: que nadie vea
 * la lista de otra persona sin conexión o al volver a Explorar.
 */
export async function olvidarGuardado() {
  try {
    sessionStorage.clear();
    localStorage.removeItem(CLAVE_AMIGOS);
    for (const k of await caches.keys()) if (k.startsWith("ramyeon-paginas")) await caches.delete(k);
  } catch {
    /* sin caché: nada que borrar */
  }
}
