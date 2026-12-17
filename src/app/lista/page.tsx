import Link from "next/link";
import { PosterCard } from "@/components/PosterCard";
import { EstaSemana } from "@/components/EstaSemana";
import { FiltrosLista } from "@/components/FiltrosLista";
import { leerFiltrosLista } from "@/lib/lista";
import { getSemana } from "@/lib/semana";
import { contarEpisodiosVistos, contarPorEstado, listar } from "@/lib/biblioteca";
import { capitulosEmitidos, getDetalle } from "@/lib/tmdb";
import { anio } from "@/lib/fechas";
import { ESTADOS, ESTADO_LABEL, esEstado, type Estado } from "@/lib/types";

export const dynamic = "force-dynamic";

const VACIO: Record<Estado, string> = {
  viendo: "No estás viendo nada. Elegí algo en Explorar.",
  para_ver: "Tu lista de pendientes está vacía.",
  vista: "Todavía no marcaste nada como Vista.",
  abandonada: "Nada abandonado. ¡Bien ahí!",
};

/** Capítulos ya emitidos que no vi, por serie (solo para las que estoy viendo). */
async function pendientes(ids: number[]): Promise<Map<number, number>> {
  const [vistos, emitidos] = await Promise.all([
    contarEpisodiosVistos(ids),
    Promise.all(ids.map((id) => getDetalle("tv", id).then(capitulosEmitidos).catch(() => 0))),
  ]);
  return new Map(ids.map((id, i) => [id, Math.max(0, emitidos[i] - (vistos.get(id) ?? 0))]));
}

export default async function MiLista({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const estado: Estado = esEstado(searchParams.estado) ? searchParams.estado : "viendo";
  const filtros = leerFiltrosLista(searchParams);
  const hayFiltros = Boolean(filtros.tipo || filtros.genero);
  const [{ titulos, generos }, conteo, semana] = await Promise.all([
    listar(estado, filtros),
    contarPorEstado(),
    estado === "viendo" ? getSemana().catch(() => []) : Promise.resolve(null),
  ]);

  const series = titulos.filter((t) => t.media === "tv").map((t) => t.id);
  const sinVer = estado === "viendo" ? await pendientes(series) : new Map<number, number>();

  return (
    <>
      <header className="pagina-header">
        <p className="pagina-marca">Ramyeon</p>
        <h1 className="pagina-titulo">Mi lista</h1>
        <p className="pagina-sub">Lo que veo, lo que quiero ver y lo que ya vi</p>
      </header>

      <nav className="pestanas" aria-label="Estados">
        {ESTADOS.map((e) => (
          <Link
            key={e}
            href={hrefPestana(e, filtros.orden, filtros.tipo)}
            className={`pestana${e === estado ? " on" : ""}`}
            aria-current={e === estado ? "page" : undefined}
            replace
          >
            {ESTADO_LABEL[e]} <span className="pestana-n">{conteo[e]}</span>
          </Link>
        ))}
      </nav>

      {semana && <EstaSemana dias={semana} />}

      {(conteo[estado] > 1 || hayFiltros) && <FiltrosLista estado={estado} filtros={filtros} generos={generos} />}

      {titulos.length === 0 ? (
        <p className="vacio">{hayFiltros ? "Nada con estos filtros." : VACIO[estado]}</p>
      ) : (
        <main className="grilla">
          {titulos.map((t, i) => {
            const n = sinVer.get(t.id) ?? 0;
            return (
              <PosterCard
                key={`${t.media}:${t.id}`}
                media={t.media}
                id={t.id}
                titulo={t.titulo}
                tituloOriginal={t.tituloOriginal}
                poster={t.poster}
                puntaje={t.puntajeTmdb}
                miNota={t.nota}
                linea={anio(t.fecha)}
                insignia={t.media === "tv" && n > 0 ? `${n} sin ver` : null}
                prioridad={i < 4}
              />
            );
          })}
        </main>
      )}
    </>
  );
}

/** Al cambiar de pestaña conservo el orden y el tipo (el género puede no existir en la otra). */
function hrefPestana(e: Estado, orden: string, tipo: string): string {
  const p = new URLSearchParams();
  if (e !== "viendo") p.set("estado", e);
  if (orden) p.set("orden", orden);
  if (tipo) p.set("tipo", tipo);
  const qs = p.toString();
  return qs ? `/lista?${qs}` : "/lista";
}
