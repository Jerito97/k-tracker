import { PaginaMarca } from "@/components/PaginaMarca";
import Link from "next/link";
import { PosterCard } from "@/components/PosterCard";
import { RamaCerezo } from "@/components/Iconos";
import { EstaSemana } from "@/components/EstaSemana";
import { FiltrosLista } from "@/components/FiltrosLista";
import { BuscarLista } from "@/components/BuscarLista";
import { getSeguidos } from "@/lib/actores";
import { getVuelven, textoVuelta } from "@/lib/vuelven";
import { leerFiltrosLista } from "@/lib/lista";
import { getSemana } from "@/lib/semana";
import { contarPorEstado, episodiosVistosPorSerie, listar } from "@/lib/biblioteca";
import { capitulosEmitidos, getDetalle } from "@/lib/tmdb";
import { BotonSiguiente } from "@/components/BotonSiguiente";
import type { Detalle } from "@/lib/types";
import { anio, diasHasta, fechaCorta, hoy } from "@/lib/fechas";
import { ESTADOS, ESTADO_LABEL, esEstado, type Estado } from "@/lib/types";

export const dynamic = "force-dynamic";

const VACIO: Record<Estado, string> = {
  viendo: "No estás viendo nada. Elegí algo en Explorar.",
  para_ver: "Tu lista de pendientes está vacía.",
  vista: "Todavía no marcaste nada como Vista.",
  abandonada: "Nada abandonado. ¡Bien ahí!",
};

interface Progreso {
  vistos: number;
  emitidos: number;
  /** El primer capítulo ya emitido que no vi (para el botón "+ Cap."). */
  siguiente: { temporada: number; episodio: number } | null;
}

/** Capítulos vistos y emitidos, y cuál sigue, por serie (solo para las que estoy viendo). */
async function progresos(ids: number[]): Promise<Map<number, Progreso>> {
  const [vistos, detalles] = await Promise.all([
    episodiosVistosPorSerie(ids),
    Promise.all(ids.map((id) => getDetalle("tv", id).catch(() => null))),
  ]);
  return new Map(
    ids.map((id, i) => {
      const d = detalles[i];
      const visto = vistos.get(id) ?? new Set<string>();
      const emitidos = d ? capitulosEmitidos(d) : 0;
      return [
        id,
        { vistos: Math.min(visto.size, emitidos), emitidos, siguiente: d ? siguienteCapitulo(d, visto) : null },
      ];
    }),
  );
}

function siguienteCapitulo(d: Detalle, vistos: Set<string>): Progreso["siguiente"] {
  const u = d.ultimoEpisodio;
  if (!u) return null;
  const temporadas = d.temporadas.filter((t) => t.numero > 0).sort((a, b) => a.numero - b.numero);
  for (const t of temporadas) {
    for (let e = 1; e <= t.episodios; e++) {
      if (t.numero > u.temporada || (t.numero === u.temporada && e > u.episodio)) return null;
      if (!vistos.has(`${t.numero}-${e}`)) return { temporada: t.numero, episodio: e };
    }
  }
  return null;
}

/** Fecha de estreno actual (según TMDB) de lo que tengo para ver y todavía no salió. */
async function estrenosPendientes(titulos: { media: "tv" | "movie"; id: number; fecha: string | null }[]) {
  const h = hoy();
  const candidatos = titulos.filter((t) => !t.fecha || t.fecha > h).slice(0, 30);
  const fechas = await Promise.all(
    candidatos.map((t) =>
      getDetalle(t.media, t.id)
        .then((d) => d.estreno)
        .catch(() => t.fecha),
    ),
  );
  const out = new Map<string, string>();
  candidatos.forEach((t, i) => {
    const f = fechas[i];
    if (f && f > h) out.set(`${t.media}:${t.id}`, f);
  });
  return out;
}

function textoEstreno(fecha: string): string {
  const d = diasHasta(fecha);
  if (d <= 0) return "Sale hoy";
  if (d === 1) return "Sale mañana";
  if (d < 30) return `En ${d} días`;
  // Dentro del próximo año no hace falta el año: "Sale el 5 feb".
  const corta = fechaCorta(fecha, true);
  return `Sale el ${d < 300 ? corta.replace(/\s\d{4}$/, "") : corta}`;
}

export default async function MiLista({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const verActores = searchParams.estado === "actores";
  const estado: Estado = esEstado(searchParams.estado) ? searchParams.estado : "viendo";
  const q = (searchParams.q ?? "").trim().slice(0, 80);
  const buscando = q.length > 0;
  const filtros = leerFiltrosLista(searchParams);
  const hayFiltros = Boolean(filtros.tipo || filtros.genero);
  const conVueltas = (estado === "vista" && !verActores) || buscando;
  const [{ titulos, generos }, conteo, semana, seguidos, vuelven] = await Promise.all([
    verActores ? Promise.resolve({ titulos: [], generos: [] }) : listar(estado, filtros, q),
    contarPorEstado(),
    estado === "viendo" && !verActores && !buscando ? getSemana().catch(() => []) : Promise.resolve(null),
    getSeguidos().catch(() => []),
    conVueltas ? getVuelven().catch(() => new Map()) : Promise.resolve(new Map()),
  ]);

  const series = titulos.filter((t) => t.media === "tv" && t.estado === "viendo").map((t) => t.id);
  const progreso =
    (estado === "viendo" || buscando) && series.length > 0 ? await progresos(series) : new Map<number, Progreso>();
  const proximos = estado === "para_ver" && !buscando ? await estrenosPendientes(titulos) : new Map<string, string>();
  const activa = buscando ? null : verActores ? "actores" : estado;
  // "Ver todos" de Vuelven, en Explorar: solo las vistas que tienen temporada nueva.
  const soloVuelven = estado === "vista" && !verActores && !buscando && searchParams.vuelven === "1";
  const mostrados = soloVuelven ? titulos.filter((t) => t.media === "tv" && vuelven.has(t.id)) : titulos;

  return (
    <>
      <header className="pagina-header lista-header">
        <RamaCerezo className="rama rama-lista" />
        <PaginaMarca />
        <h1 className="pagina-titulo">Mi lista</h1>
        <p className="pagina-sub">Lo que veo, lo que quiero ver y lo que ya vi</p>
        <BuscarLista q={q} volverA={hrefPestana(estado, filtros.orden, filtros.tipo)} />
      </header>

      <nav className="pestanas" aria-label="Estados">
        {ESTADOS.map((e) => (
          <Link
            key={e}
            href={hrefPestana(e, filtros.orden, filtros.tipo)}
            className={`pestana${e === activa ? " on" : ""}`}
            aria-current={e === activa ? "page" : undefined}
            replace
          >
            {ESTADO_LABEL[e]} <span className="pestana-n">{conteo[e]}</span>
          </Link>
        ))}
        <Link
          href="/lista?estado=actores"
          className={`pestana${activa === "actores" ? " on" : ""}`}
          aria-current={activa === "actores" ? "page" : undefined}
          replace
        >
          Mis actores <span className="pestana-n">{seguidos.length}</span>
        </Link>
      </nav>

      {verActores && !buscando ? (
        seguidos.length === 0 ? (
          <p className="vacio">
            Todavía no seguís a nadie. Entrá a un actor o actriz desde el reparto de una ficha y tocá “Seguir”.
          </p>
        ) : (
          <ul className="actores actores-seguidos">
            {seguidos.map((a) => (
              <li key={a.id}>
                <Link href={`/persona/${a.id}`} className="actor">
                  {a.foto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.foto} alt="" loading="lazy" />
                  ) : (
                    <span className="actor-vacio">{a.nombre.charAt(0)}</span>
                  )}
                  <span className="actor-nombre">{a.nombre}</span>
                  <span className="actor-n">★</span>
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : (
        <>
          {semana && <EstaSemana dias={semana} />}

          {buscando && (
            <p className="lista-resultados">
              {titulos.length === 0
                ? `Nada en tu lista con “${q}”.`
                : `${titulos.length} ${titulos.length === 1 ? "resultado" : "resultados"} en toda tu lista`}
            </p>
          )}

          {!buscando && (conteo[estado] > 1 || hayFiltros) && (
            <FiltrosLista estado={estado} filtros={filtros} generos={generos} />
          )}

          {soloVuelven && (
            <p className="lista-resultados lista-solo">
              {mostrados.length === 1 ? "1 serie vuelve" : `${mostrados.length} series vuelven`}
              <Link href={hrefPestana(estado, filtros.orden, filtros.tipo)} replace className="lista-quitar">
                Ver todas las vistas
              </Link>
            </p>
          )}

          {mostrados.length === 0 ? (
            !buscando && <p className="vacio">{hayFiltros ? "Nada con estos filtros." : VACIO[estado]}</p>
          ) : (
            <main className="grilla">
              {mostrados.map((t, i) => {
                const pr = progreso.get(t.id) ?? null;
                const n = pr ? pr.emitidos - pr.vistos : 0;
                const sale = proximos.get(`${t.media}:${t.id}`);
                const tarjeta = (
                  <PosterCard
                    key={`${t.media}:${t.id}`}
                    media={t.media}
                    id={t.id}
                    titulo={t.titulo}
                    tituloOriginal={t.tituloOriginal}
                    poster={t.poster}
                    puntaje={t.puntajeTmdb}
                    miNota={t.nota}
                    estado={buscando ? t.estado : null}
                    linea={anio(sale ?? t.fecha)}
                    insignia={
                      t.media === "tv" && n > 0
                        ? `${n} sin ver`
                        : t.media === "tv" && vuelven.has(t.id)
                          ? textoVuelta(vuelven.get(t.id)!)
                          : sale
                            ? textoEstreno(sale)
                            : null
                    }
                    insigniaTono={n > 0 ? "vino" : undefined}
                    progreso={pr}
                    prioridad={i < 4}
                  />
                );
                if (!pr?.siguiente || t.estado !== "viendo") return tarjeta;
                return (
                  <div key={`${t.media}:${t.id}`} className="poster-con-accion">
                    {tarjeta}
                    <BotonSiguiente
                      key={`${pr.siguiente.temporada}-${pr.siguiente.episodio}`}
                      tvId={t.id}
                      temporada={pr.siguiente.temporada}
                      episodio={pr.siguiente.episodio}
                    />
                  </div>
                );
              })}
            </main>
          )}
        </>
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
