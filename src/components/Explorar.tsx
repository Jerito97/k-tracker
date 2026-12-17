"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PosterCard } from "./PosterCard";
import { IconoBowl, IconoBuscar, IconoCheck, IconoX, RamaCerezo } from "./Iconos";
import { Desplegable } from "./Desplegable";
import type { Proveedor, TituloResumen } from "@/lib/types";
import { CAPITULOS, MODOS, PUNTAJES, TIPOS, escribirFiltros, type EstadoFiltros, type Modo } from "@/lib/filtros";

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
  /** "Para vos" y "De tus actores" (vienen del servidor, por streaming). */
  destacados?: React.ReactNode;
}

export interface PaginaExplorar {
  items: TituloResumen[];
  page: number;
  hayMas: boolean;
}

const CACHE = "ilgi:explorar:";

function lineaPara(modo: Modo, t: TituloResumen): string {
  if (!t.fecha) return "";
  if (modo === "proximamente") {
    const d = diasHasta(t.fecha);
    if (d <= 0) return "Sale hoy";
    if (d === 1) return "Sale mañana";
    if (d < 30) return `En ${d} días · ${fechaCorta(t.fecha, true)}`;
    return `Sale el ${fechaCorta(t.fecha, true)}`;
  }
  if (modo === "estrenos") return `Estreno: ${fechaCorta(t.fecha)}`;
  return anio(t.fecha);
}

export function Explorar({ iniciales, opciones, primera, destacados }: Props) {
  const [filtros, setFiltros] = useState<EstadoFiltros>(iniciales);
  const [datos, setDatos] = useState<PaginaExplorar>(primera ?? { items: [], page: 0, hayMas: true });
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [buscadorAbierto, setBuscadorAbierto] = useState(false);

  const [busqueda, setBusqueda] = useState("");
  const [resultados, setResultados] = useState<TituloResumen[] | null>(null);
  const [buscando, setBuscando] = useState(false);

  const qs = escribirFiltros(filtros).toString();
  const pedido = useRef(0);
  // La primera página del servidor sirve solo para los filtros con los que se abrió la pantalla.
  const delServidor = useRef(primera ? { qs, datos: primera } : null);
  const sentinela = useRef<HTMLDivElement>(null);
  const modos = useRef<HTMLDivElement>(null);
  // Última posición de scroll mientras estoy en Explorar. No leo window.scrollY al
  // salir porque para entonces la ficha nueva ya llevó la página arriba de todo.
  const ultimoScroll = useRef(0);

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
        const { datos: d, scroll } = JSON.parse(guardado) as { datos: PaginaExplorar; scroll: number };
        setDatos(d);
        ultimoScroll.current = scroll;
        restaurarScroll(scroll);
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
        return;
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
        sessionStorage.setItem(CACHE + qs, JSON.stringify({ datos, scroll: ultimoScroll.current }));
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
    window.scrollTo({ top: 0 });
  };

  const lista = resultados ?? datos.items;
  const soloPelis = filtros.tipo === "movie";
  const nombreProveedor = opciones.proveedores.find((p) => p.id === filtros.proveedor)?.nombre;
  const anios = Array.from({ length: opciones.anioMax - 1989 }, (_, i) => opciones.anioMax - i);

  // Con cuatro modos la fila no entra en el ancho del iPhone: deja visible el elegido
  // (sin mover la página en vertical).
  useEffect(() => {
    const fila = modos.current;
    const on = fila?.querySelector<HTMLElement>(".modo.on");
    if (!fila || !on) return;
    const izq = on.offsetLeft - fila.offsetLeft;
    if (izq < fila.scrollLeft || izq + on.offsetWidth > fila.scrollLeft + fila.clientWidth)
      fila.scrollTo({ left: izq - 16, behavior: "smooth" });
  }, [filtros.modo]);

  return (
    <>
      <header className="explorar-header">
        <RamaCerezo className="rama" />
        <div className="marca">
          <div className="marca-linea">
            <h1 className="marca-nombre">Ramyeon</h1>
            <IconoBowl className="marca-bowl" />
          </div>
          <p className="marca-sub">Mi tracker de k-dramas y películas</p>
        </div>
        <button
          className="boton-icono buscar-toggle"
          aria-label={buscadorAbierto ? "Cerrar búsqueda" : "Buscar"}
          onClick={() => {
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

      {!resultados && destacados}

      {!resultados && (
        <div className="filtros-barra">
          <div className="modos" role="tablist" ref={modos}>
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
          <div className="filtros-fila">
            <Desplegable
              label="Tipo"
              valor={filtros.tipo === "todo" ? "" : filtros.tipo}
              texto={filtros.tipo === "todo" ? null : TIPOS.find((t) => t.valor === filtros.tipo)?.label}
              opciones={TIPOS.filter((t) => t.valor !== "todo").map((t) => ({ valor: t.valor, label: t.label }))}
              todos="Series y películas"
              onChange={(v) =>
                cambiar({ tipo: (v || "todo") as EstadoFiltros["tipo"], ...(v === "movie" ? { capitulos: undefined } : {}) })
              }
            />
            <Desplegable
              label="Género"
              valor={filtros.genero ?? ""}
              opciones={opciones.generos.map((g) => ({ valor: g, label: g }))}
              todos="Todos los géneros"
              onChange={(v) => cambiar({ genero: v || undefined })}
            />
            <Desplegable
              label="Año"
              valor={filtros.anio ? String(filtros.anio) : ""}
              opciones={anios.map((a) => ({ valor: String(a), label: String(a) }))}
              todos="Cualquier año"
              onChange={(v) => cambiar({ anio: v ? Number(v) : undefined })}
            />
            {opciones.proveedores.length > 0 && (
              <Desplegable
                label="Plataforma"
                valor={filtros.proveedor ? String(filtros.proveedor) : ""}
                texto={nombreProveedor}
                opciones={opciones.proveedores.map((p) => ({ valor: String(p.id), label: p.nombre }))}
                todos="Todas (Argentina)"
                onChange={(v) => cambiar({ proveedor: v ? Number(v) : undefined })}
              />
            )}
            <Desplegable
              label="Puntaje"
              valor={filtros.puntajeMin ? String(filtros.puntajeMin) : ""}
              texto={filtros.puntajeMin ? `★ ${filtros.puntajeMin}+` : null}
              opciones={PUNTAJES.map((p) => ({ valor: String(p), label: `${p} o más` }))}
              todos="Cualquier puntaje"
              onChange={(v) => cambiar({ puntajeMin: v ? Number(v) : undefined })}
            />
            {!soloPelis && (
              <Desplegable
                label="Capítulos"
                valor={filtros.capitulos ?? ""}
                texto={filtros.capitulos ? `${CAPITULOS.find((c) => c.valor === filtros.capitulos)?.label} caps.` : null}
                opciones={CAPITULOS.map((c) => ({ valor: c.valor, label: c.label }))}
                todos="Cualquier cantidad"
                onChange={(v) => cambiar({ capitulos: (v || undefined) as EstadoFiltros["capitulos"] })}
              />
            )}
            <label className="check-pill">
              Ocultar vistos
              <input
                type="checkbox"
                checked={!!filtros.ocultarVistas}
                onChange={(e) => cambiar({ ocultarVistas: e.target.checked })}
              />
              <span className="check-caja" aria-hidden="true">
                <IconoCheck />
              </span>
            </label>
          </div>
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
          <PosterCard
            key={`${t.media}:${t.id}`}
            media={t.media}
            id={t.id}
            titulo={t.titulo}
            tituloOriginal={t.tituloOriginal}
            poster={t.poster}
            puntaje={t.puntaje}
            estado={t.estado}
            linea={resultados ? anio(t.fecha) : lineaPara(filtros.modo, t)}
            insignia={t.actor ? `★ ${t.actor}` : null}
            prioridad={i < 4}
          />
        ))}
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
    </>
  );
}

/**
 * Vuelve a la posición guardada. Reintenta unos cuadros porque la grilla
 * restaurada puede tardar en tener la altura suficiente.
 */
function restaurarScroll(y: number) {
  let intentos = 0;
  const paso = () => {
    window.scrollTo(0, y);
    if (Math.abs(window.scrollY - y) > 2 && ++intentos < 40) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}
