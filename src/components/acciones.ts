"use client";

import type { Estado, Media } from "@/lib/types";

async function pedir(url: string, init: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: { "content-type": "application/json", ...(init.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    window.location.href = `/entrar?volver=${encodeURIComponent(location.pathname)}`;
  }
  if (!res.ok) throw new Error(data.error || "No se pudo guardar");
  return data;
}

export function guardar(media: Media, id: number, cambios: { estado?: Estado; nota?: number | null; resena?: string | null }) {
  return pedir(`/api/biblioteca/${media}/${id}`, { method: "PUT", body: JSON.stringify(cambios) });
}

export function quitar(media: Media, id: number) {
  return pedir(`/api/biblioteca/${media}/${id}`, { method: "DELETE" });
}

export function marcar(tvId: number, episodios: { temporada: number; episodio: number }[], visto: boolean) {
  return pedir(`/api/episodios/${tvId}`, { method: "POST", body: JSON.stringify({ episodios, visto }) });
}

export function seguirActor(id: number, seguir: boolean) {
  return pedir(`/api/actores/${id}`, { method: seguir ? "PUT" : "DELETE" });
}

export function cambiarTerminado(media: Media, id: number, fecha: string) {
  return pedir(`/api/biblioteca/${media}/${id}`, { method: "PUT", body: JSON.stringify({ terminadoEn: fecha }) });
}
