"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PosterCard } from "./PosterCard";
import { HojaFiltros, type OpcionesFiltros } from "./HojaFiltros";
import type { TituloResumen } from "@/lib/types";
import {
  MODOS,
  TIPOS,
  escribirFiltros,
  filtrosActivos,
  type EstadoFiltros,
  type Modo,
} from "@/lib/filtros";
import { anio, diasHasta, fechaCorta } from "@/lib/fechas";

interface Props {
  iniciales: EstadoFiltros;
  opciones: OpcionesFiltros;
}

interface Pagina {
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
  if (modo === "estrenos") return fechaCorta(t.fecha, true);
  return anio(t.fecha);
}

export function Explorar({ iniciales, opciones }: Props) {
  const [filtros, setFiltros] = useState<EstadoFiltros>(iniciales);
  const [datos, setDatos] = useState<Pagina>({ items: [], page: 0, hayMas: true });
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hojaAbierta, setHojaAbierta] = useState(false);

  const [busqueda, setBusqueda] = useState("");
  const [resultados, setResultados] = useState<TituloResumen[] | null>(null);
  const [buscando, setBuscando] = useState(false);

  const qs = escribirFiltros(filtros).toString();
  const pedido = useRef(0);
  const sentinela = useRef<HTMLDivElement>(null);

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
        const { datos: d, scroll } = JSON.parse(guardado) as { datos: Pagina; scroll: number };
        setDatos(d);
        requestAnimationFrame(() => window.scrollTo(0, scroll));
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
    setDatos({ items: [], page: 0, hayMas: true });
    cargar(1, []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qs, cargar]);

  // Guardo lo cargado y el scroll, para volver al mismo lugar.
  useEffect(() => {
    if (datos.page === 0) return;
    const guardar = () => {
      try {
        sessionStorage.setItem(CACHE + qs, JSON.stringify({ datos, scroll: window.scrollY }));
      } catch {
        /* sin espacio: no importa */
      }
    };
    guardar();
    window.addEventListener("pagehide", guardar);
    let timer = 0;
    const onScroll = () => {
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

  const activos = filtrosActivos(filtros);
  const lista = resultados ?? datos.items;

  return (
    <>
      <header className="explorar-header">
        <div className="marca">
          <span className="marca-ko" lang="ko">일기</span>
          <span className="marca-es">Ilgi</span>
        </div>
        <label className="buscador">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.5 4.5" />
          </svg>
          <input
            type="search"
            placeholder="Buscar un drama o una peli"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            enterKeyHint="search"
            autoCorrect="off"
          />
        </label>
      </header>

      {!resultados && (
        <div className="filtros-barra">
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
          <div className="filtros-fila">
            {TIPOS.map((t) => (
              <button
                key={t.valor}
                className={`chip${filtros.tipo === t.valor ? " on" : ""}`}
                onClick={() => cambiar({ tipo: t.valor })}
              >
                {t.label}
              </button>
            ))}
            <button className={`chip chip-filtros${activos ? " on" : ""}`} onClick={() => setHojaAbierta(true)}>
              Filtros{activos ? ` · ${activos}` : ""}
            </button>
          </div>
          {filtros.modo === "emision" && filtros.tipo === "movie" && (
            <p className="nota-chica">Para películas: estrenadas en las últimas semanas.</p>
          )}
        </div>
      )}

      {resultados && (
        <div className="seccion-titulo">
          <span>{buscando ? "Buscando…" : `Resultados para “${busqueda.trim()}”`}</span>
          <button className="link" onClick={() => setBusqueda("")}>
            Cerrar
          </button>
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

      {hojaAbierta && (
        <HojaFiltros
          filtros={filtros}
          opciones={opciones}
          onCerrar={() => setHojaAbierta(false)}
          onAplicar={(f) => {
            setHojaAbierta(false);
            cambiar(f);
          }}
        />
      )}
    </>
  );
}
