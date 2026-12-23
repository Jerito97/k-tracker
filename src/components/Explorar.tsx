"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { PosterCard } from "./PosterCard";
import { IconoBuscar, IconoFiltros, IconoX } from "./Iconos";
import { HojaFiltros } from "./HojaFiltros";
import type { Proveedor, TituloResumen } from "@/lib/types";
import { CAPITULOS, MODOS, TIPOS, escribirFiltros, type EstadoFiltros, type Modo } from "@/lib/filtros";

export interface OpcionesFiltros {
  generos: string[];
  proveedores: Proveedor[];
  anioMax: number;
}
import { anio, diasHasta, fechaCorta } from "@/lib/fechas";

interface Props {
  iniciales: EstadoFiltros;
  opciones: OpcionesFiltros;
  /** Primera página ya cargada en el servidor (para los filtros iniciales). */
  primera?: PaginaExplorar | null;
  /** El título grande de arriba (viene del servidor, por streaming). */
  portada?: React.ReactNode;
  /** Vuelven, Para vos y De tus actores: van intercaladas en la grilla. */
  filas?: React.ReactNode[];
}

export interface PaginaExplorar {
  items: TituloResumen[];
  page: number;
  hayMas: boolean;
}

const CACHE = "ilgi:explorar:";
/** Cada cuántos títulos entra una fila (múltiplo de 2 y de 3 columnas: nunca deja huecos). */
const CADA = 6;

function lineaPara(modo: Modo, t: TituloResumen): string {
  if (!t.fecha) return "";
  if (modo === "proximamente") {
    const d = diasHasta(t.fecha);
    if (d <= 0) return "Sale hoy";
    if (d === 1) return "Sale mañana";
    if (d < 30) return `En ${d} días · ${fechaCorta(t.fecha, true)}`;
    return `Sale el ${fechaCorta(t.fecha, true)}`;
  }
  if (modo === "estrenos") return fechaCorta(t.fecha);
  return anio(t.fecha);
}

export function Explorar({ iniciales, opciones, primera, portada, filas = [] }: Props) {
  const [filtros, setFiltros] = useState<EstadoFiltros>(iniciales);
  const [datos, setDatos] = useState<PaginaExplorar>(primera ?? { items: [], page: 0, hayMas: true });
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [buscadorAbierto, setBuscadorAbierto] = useState(false);
  const [hojaAbierta, setHojaAbierta] = useState(false);
  const cerrarHoja = useCallback(() => setHojaAbierta(false), []);

  const [busqueda, setBusqueda] = useState("");
  const [resultados, setResultados] = useState<TituloResumen[] | null>(null);
  const [buscando, setBuscando] = useState(false);

  const qs = escribirFiltros(filtros).toString();
  const pedido = useRef(0);
  // La primera página del servidor sirve solo para los filtros con los que se abrió la pantalla.
  const delServidor = useRef(primera ? { qs, datos: primera } : null);
  const sentinela = useRef<HTMLDivElement>(null);
  const anclaFiltros = useRef<HTMLDivElement>(null);
  // Última posición de scroll mientras estoy en Explorar. No leo window.scrollY al
  // salir porque para entonces la ficha nueva ya llevó la página arriba de todo.
  const ultimoScroll = useRef(0);
  // La tarjeta que estaba a la vista: sirve para volver justo ahí aunque las filas lleguen después.
  const ultimaAncla = useRef<Ancla | null>(null);

  const cargar = useCallback(
    async (page: number, base: TituloResumen[]) => {
      const id = ++pedido.current;
      setCargando(true);
      setError(null);
      try {
        const params = new URLSearchParams(qs);
        params.set("page", String(page));
        const res = await fetch(`/api/explorar?${params}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "No se pudo cargar");
        if (id !== pedido.current) return;
        // Evita duplicados entre páginas.
        const vistos = new Set(base.map((i) => `${i.media}:${i.id}`));
        const nuevos = (data.items as TituloResumen[]).filter((i) => !vistos.has(`${i.media}:${i.id}`));
        setDatos({ items: [...base, ...nuevos], page: data.page ?? page, hayMas: data.hayMas });
      } catch (e) {
        if (id === pedido.current) setError(e instanceof Error ? e.message : "Error");
      } finally {
        if (id === pedido.current) setCargando(false);
      }
    },
    [qs]
  );

  // Cuando cambian los filtros: URL + recarga (o restauro lo que ya había al volver de una ficha).
  useEffect(() => {
    const url = qs ? `/?${qs}` : "/";
    window.history.replaceState(window.history.state, "", url);

    const guardado = sessionStorage.getItem(CACHE + qs);
    if (guardado) {
      try {
        const { datos: d, scroll, ancla } = JSON.parse(guardado) as {
          datos: PaginaExplorar;
          scroll: number;
          ancla?: Ancla | null;
        };
        setDatos(d);
        ultimoScroll.current = scroll;
        ultimaAncla.current = ancla ?? null;
        const soltar = restaurarScroll(scroll, ancla ?? null);
        // Los estados (Viendo, Vista…) pueden haber cambiado en la ficha: los refresco.
        fetch("/api/estados")
          .then((r) => (r.ok ? r.json() : null))
          .then((e: { estados: Record<string, TituloResumen["estado"]> } | null) => {
            if (!e) return;
            setDatos((prev) => {
              let items = prev.items.map((i) => ({ ...i, estado: e.estados[`${i.media}:${i.id}`] ?? null }));
              if (filtros.ocultarVistas) items = items.filter((i) => i.estado !== "vista");
              return { ...prev, items };
            });
          })
          .catch(() => {});
        return soltar;
      } catch {
        /* sigue y recarga */
      }
    }
    const inicial = delServidor.current;
    delServidor.current = null;
    if (inicial && inicial.qs === qs) {
      setDatos(inicial.datos);
      return;
    }
    setDatos({ items: [], page: 0, hayMas: true });
    cargar(1, []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qs, cargar]);

  // Guardo lo cargado y el scroll, para volver al mismo lugar.
  useEffect(() => {
    if (datos.page === 0) return;
    const guardar = () => {
      try {
        sessionStorage.setItem(CACHE + qs, JSON.stringify({ datos, scroll: ultimoScroll.current, ancla: ultimaAncla.current }));
      } catch {
        /* sin espacio: no importa */
      }
    };
    guardar();
    window.addEventListener("pagehide", guardar);
    let timer = 0;
    const onScroll = () => {
      if (window.location.pathname !== "/") return; // ya me fui a otra pantalla
      ultimoScroll.current = window.scrollY;
      ultimaAncla.current = tarjetaALaVista();
      window.clearTimeout(timer);
      timer = window.setTimeout(guardar, 150);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      guardar();
      window.removeEventListener("pagehide", guardar);
      window.removeEventListener("scroll", onScroll);
    };
  }, [datos, qs]);

  // Scroll infinito.
  useEffect(() => {
    const el = sentinela.current;
    if (!el || resultados) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !cargando && datos.hayMas && !error && datos.page > 0) {
          cargar(datos.page + 1, datos.items);
        }
      },
      { rootMargin: "800px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [cargando, datos, error, cargar, resultados]);

  // Búsqueda por nombre (con un pequeño retardo mientras escribís).
  useEffect(() => {
    const q = busqueda.trim();
    if (q.length < 2) {
      setResultados(null);
      return;
    }
    setBuscando(true);
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/buscar?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setResultados(data.items);
      } catch {
        setResultados([]);
      } finally {
        setBuscando(false);
      }
    }, 350);
    return () => window.clearTimeout(t);
  }, [busqueda]);

  const cambiar = (parcial: Partial<EstadoFiltros>) => {
    setFiltros((f) => ({ ...f, ...parcial }));
    // Si estaba más abajo, vuelvo al comienzo de los resultados (no al principio de la página);
    // si estaba más arriba (Vuelven, Para vos…), no me muevo.
    const ancla = anclaFiltros.current;
    if (ancla) {
      const y = ancla.getBoundingClientRect().top + window.scrollY;
      if (window.scrollY > y) window.scrollTo({ top: y });
    }
  };

  const lista = resultados ?? datos.items;
  const soloPelis = filtros.tipo === "movie";
  const anios = Array.from({ length: opciones.anioMax - 1989 }, (_, i) => opciones.anioMax - i);
  const activos = filtrosActivos(filtros, opciones.proveedores);
  const conPortada = !buscadorAbierto && !resultados;

  return (
    <>
      <header className="explorar-header">
        <h1 className="marca-nombre">Ramyeon</h1>
        <button
          className="boton-icono"
          aria-label={buscadorAbierto ? "Cerrar búsqueda" : "Buscar"}
          onClick={() => {
            if (!buscadorAbierto) window.scrollTo(0, 0);
            setBuscadorAbierto((v) => !v);
            setBusqueda("");
          }}
        >
          {buscadorAbierto ? <IconoX /> : <IconoBuscar />}
        </button>
      </header>

      {buscadorAbierto && (
        <label className="buscador">
          <IconoBuscar />
          <input
            type="search"
            placeholder="Buscar un drama o una peli"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            enterKeyHint="search"
            autoCorrect="off"
            autoFocus
          />
        </label>
      )}

      {conPortada && portada}

      <div ref={anclaFiltros} aria-hidden="true" />
      {!resultados && (
        <div className="filtros-barra">
          <div className="modos-fila">
            <div className="modos" role="tablist">
              {MODOS.map((m) => (
                <button
                  key={m.valor}
                  role="tab"
                  aria-selected={filtros.modo === m.valor}
                  className={`modo${filtros.modo === m.valor ? " on" : ""}`}
                  onClick={() => cambiar({ modo: m.valor })}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              className={`boton-filtros${activos.length > 0 ? " on" : ""}`}
              aria-label={activos.length > 0 ? `Filtros (${activos.length} activos)` : "Filtros"}
              onClick={() => setHojaAbierta(true)}
            >
              <IconoFiltros />
            </button>
          </div>
          {activos.length > 0 && (
            <div className="activos">
              {activos.map((f) => (
                <button key={f.label} className="activo" onClick={() => cambiar(f.quitar)} aria-label={`Quitar ${f.label}`}>
                  {f.label}
                  <IconoX />
                </button>
              ))}
            </div>
          )}
          {filtros.modo === "emision" && soloPelis && (
            <p className="nota-chica">Para películas: estrenadas en las últimas semanas.</p>
          )}
        </div>
      )}

      {resultados && (
        <div className="seccion-titulo">
          <span>{buscando ? "Buscando…" : `Resultados para “${busqueda.trim()}”`}</span>
        </div>
      )}

      <main className="grilla">
        {lista.map((t, i) => (
          <Fragment key={`${t.media}:${t.id}`}>
            <PosterCard
              media={t.media}
              id={t.id}
              titulo={t.titulo}
              tituloOriginal={t.tituloOriginal}
              poster={t.poster}
              puntaje={t.puntaje}
              estado={t.estado}
              linea={resultados ? anio(t.fecha) : lineaPara(filtros.modo, t)}
              insignia={t.actor && (resultados || !t.motivo) ? `Con ${t.actor}` : null}
              motivo={resultados ? null : t.motivo}
              prioridad={i < 4}
            />
            {!resultados && (i + 1) % CADA === 0 && filas[(i + 1) / CADA - 1]}
          </Fragment>
        ))}
        {/* Si hay pocos resultados, las filas que no entraron van al final. */}
        {!resultados && !datos.hayMas && filas.slice(Math.floor(lista.length / CADA))}
        {(cargando || buscando) &&
          lista.length === 0 &&
          Array.from({ length: 6 }, (_, i) => <div key={i} className="poster-esqueleto" />)}
      </main>

      {!resultados && (
        <div ref={sentinela} className="explorar-fin">
          {error ? (
            <div className="aviso">
              <p>{error}</p>
              <button className="boton" onClick={() => cargar(datos.page + 1, datos.items)}>
                Reintentar
              </button>
            </div>
          ) : cargando && lista.length > 0 ? (
            <span className="cargando">Cargando…</span>
          ) : !datos.hayMas && lista.length === 0 && !cargando ? (
            <p className="vacio">No hay títulos con estos filtros.</p>
          ) : !datos.hayMas ? (
            <span className="fin" lang="ko">끝</span>
          ) : null}
        </div>
      )}
      {resultados && !buscando && resultados.length === 0 && (
        <p className="vacio">No encontré títulos coreanos con ese nombre.</p>
      )}
      {hojaAbierta && (
        <HojaFiltros
          filtros={filtros}
          generos={opciones.generos}
          proveedores={opciones.proveedores}
          anios={anios}
          cambiar={cambiar}
          cerrar={cerrarHoja}
        />
      )}
    </>
  );
}

/** Los filtros puestos, para mostrarlos (y sacarlos) de a uno. */
function filtrosActivos(f: EstadoFiltros, proveedores: Proveedor[]) {
  const out: { label: string; quitar: Partial<EstadoFiltros> }[] = [];
  const si = (label: string | false | undefined, quitar: Partial<EstadoFiltros>) => label && out.push({ label, quitar });
  si(f.modo !== "imprescindibles" && f.prometen && "Prometen", { prometen: false });
  si(f.tipo !== "todo" && TIPOS.find((t) => t.valor === f.tipo)?.label, { tipo: "todo" });
  si(f.genero, { genero: undefined });
  si(!!f.anio && String(f.anio), { anio: undefined });
  si(!!f.proveedor && (proveedores.find((p) => p.id === f.proveedor)?.nombre ?? "Plataforma"), { proveedor: undefined });
  si(!!f.puntajeMin && `★ ${f.puntajeMin} o más`, { puntajeMin: undefined });
  si(f.capitulos && `${CAPITULOS.find((c) => c.valor === f.capitulos)?.label} caps.`, { capitulos: undefined });
  si(f.ocultarVistas && "Sin las vistas", { ocultarVistas: false });
  return out;
}

interface Ancla {
  href: string;
  /** Distancia de la tarjeta al borde de arriba de la pantalla. */
  y: number;
}

/** La tarjeta de la grilla (no de las filas) que está en el medio de la pantalla. */
function tarjetaALaVista(): Ancla | null {
  const el = document
    .elementFromPoint(window.innerWidth / 4, window.innerHeight / 2)
    ?.closest<HTMLAnchorElement>(".grilla > .poster-card");
  return el ? { href: el.getAttribute("href") ?? "", y: el.getBoundingClientRect().top } : null;
}

/**
 * Vuelve a la posición guardada. Durante un par de segundos corrige lo que se
 * corra la página (la portada y las filas llegan después), salvo que yo la toque.
 */
function restaurarScroll(y: number, ancla: Ancla | null) {
  let vivo = true;
  const fin = performance.now() + 2500;
  const gestos = ["touchstart", "wheel", "keydown", "pointerdown"] as const;
  const soltar = () => {
    vivo = false;
    gestos.forEach((g) => window.removeEventListener(g, soltar));
  };
  gestos.forEach((g) => window.addEventListener(g, soltar, { passive: true }));
  const paso = () => {
    if (!vivo) return;
    const el = ancla && document.querySelector(`.grilla > .poster-card[href="${CSS.escape(ancla.href)}"]`);
    const destino = el ? window.scrollY + el.getBoundingClientRect().top - ancla.y : y;
    if (Math.abs(window.scrollY - destino) > 2) window.scrollTo(0, destino);
    if (performance.now() < fin) requestAnimationFrame(paso);
    else soltar();
  };
  requestAnimationFrame(paso);
  return soltar;
}
