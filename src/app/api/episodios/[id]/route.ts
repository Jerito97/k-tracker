import { NextRequest, NextResponse } from "next/server";
import { marcarEpisodios } from "@/lib/biblioteca";
import { getTemporada } from "@/lib/tmdb";
import { errorJson, idValido } from "../../_util";

/**
 * Marca o desmarca capítulos de una serie.
 * Body: { episodios: [{ temporada, episodio }], visto: boolean }
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const tvId = idValido(params.id);
  if (!tvId) return NextResponse.json({ error: "Serie inválida." }, { status: 400 });

  const body = (await req.json().catch(() => ({}))) as {
    episodios?: { temporada?: unknown; episodio?: unknown }[];
    visto?: unknown;
  };
  const lista = Array.isArray(body.episodios) ? body.episodios.slice(0, 500) : [];
  const episodios = lista
    .map((e) => ({ temporada: Number(e.temporada), episodio: Number(e.episodio) }))
    .filter((e) => Number.isInteger(e.temporada) && e.temporada > 0 && Number.isInteger(e.episodio) && e.episodio > 0);

  if (episodios.length === 0 || typeof body.visto !== "boolean") {
    return NextResponse.json({ error: "Faltan los capítulos a marcar." }, { status: 400 });
  }

  try {
    // Duración real de cada capítulo (para las horas vistas).
    const temporadas = [...new Set(episodios.map((e) => e.temporada))];
    const datos = await Promise.all(temporadas.map((t) => getTemporada(tvId, t).catch(() => [])));
    const duracion = new Map(datos.flat().map((e) => [`${e.temporada}-${e.episodio}`, e.duracion]));

    const terminada = await marcarEpisodios(
      tvId,
      episodios.map((e) => ({ ...e, duracion: duracion.get(`${e.temporada}-${e.episodio}`) ?? null })),
      body.visto
    );
    return NextResponse.json({ ok: true, terminada });
  } catch (err) {
    return errorJson(err);
  }
}
