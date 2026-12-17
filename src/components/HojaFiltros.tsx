"use client";

import { useEffect, useState } from "react";
import { CAPITULOS, PUNTAJES, type EstadoFiltros } from "@/lib/filtros";
import type { Proveedor } from "@/lib/types";

export interface OpcionesFiltros {
  generos: string[];
  proveedores: Proveedor[];
  anioMax: number;
}

interface Props {
  filtros: EstadoFiltros;
  opciones: OpcionesFiltros;
  onCerrar: () => void;
  onAplicar: (f: Partial<EstadoFiltros>) => void;
}

export function HojaFiltros({ filtros, opciones, onCerrar, onAplicar }: Props) {
  const [f, setF] = useState<EstadoFiltros>(filtros);
  const set = (p: Partial<EstadoFiltros>) => setF((prev) => ({ ...prev, ...p }));

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onCerrar]);

  const anios = Array.from({ length: opciones.anioMax - 1989 }, (_, i) => opciones.anioMax - i);
  const soloPelis = f.tipo === "movie";

  return (
    <div className="hoja-fondo" onClick={onCerrar}>
      <div className="hoja" role="dialog" aria-modal="true" aria-label="Filtros" onClick={(e) => e.stopPropagation()}>
        <div className="hoja-agarre" />
        <div className="hoja-cabecera">
          <h2>Filtros</h2>
          <button className="link" onClick={onCerrar}>
            Cerrar
          </button>
        </div>

        <div className="hoja-cuerpo">
          <section>
            <h3>Género</h3>
            <div className="chips">
              <button className={`chip${!f.genero ? " on" : ""}`} onClick={() => set({ genero: undefined })}>
                Todos
              </button>
              {opciones.generos.map((g) => (
                <button key={g} className={`chip${f.genero === g ? " on" : ""}`} onClick={() => set({ genero: g })}>
                  {g}
                </button>
              ))}
            </div>
          </section>

          <section className="hoja-dos">
            <div>
              <h3>Año</h3>
              <select
                className="select"
                value={f.anio ?? ""}
                onChange={(e) => set({ anio: e.target.value ? Number(e.target.value) : undefined })}
              >
                <option value="">Cualquiera</option>
                {anios.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <h3>Puntaje TMDB</h3>
              <div className="chips">
                <button className={`chip${!f.puntajeMin ? " on" : ""}`} onClick={() => set({ puntajeMin: undefined })}>
                  Todos
                </button>
                {PUNTAJES.map((p) => (
                  <button key={p} className={`chip${f.puntajeMin === p ? " on" : ""}`} onClick={() => set({ puntajeMin: p })}>
                    {p}+
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className={soloPelis ? "deshabilitada" : ""}>
            <h3>Capítulos {soloPelis && <small>(solo series)</small>}</h3>
            <div className="chips">
              <button className={`chip${!f.capitulos ? " on" : ""}`} onClick={() => set({ capitulos: undefined })}>
                Cualquiera
              </button>
              {CAPITULOS.map((c) => (
                <button
                  key={c.valor}
                  className={`chip${f.capitulos === c.valor ? " on" : ""}`}
                  onClick={() => set({ capitulos: c.valor })}
                  disabled={soloPelis}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </section>

          <section>
            <label className="interruptor">
              <input
                type="checkbox"
                checked={!!f.ocultarVistas}
                onChange={(e) => set({ ocultarVistas: e.target.checked })}
              />
              <span className="interruptor-pista" />
              Ocultar los que ya vi
            </label>
          </section>

          {opciones.proveedores.length > 0 && (
            <section>
              <h3>Plataforma en Argentina</h3>
              <p className="nota-chica">Solo lo que figura oficialmente en TMDB para Argentina.</p>
              <div className="chips">
                <button className={`chip${!f.proveedor ? " on" : ""}`} onClick={() => set({ proveedor: undefined })}>
                  Todas
                </button>
                {opciones.proveedores.map((p) => (
                  <button
                    key={p.id}
                    className={`chip chip-logo${f.proveedor === p.id ? " on" : ""}`}
                    onClick={() => set({ proveedor: p.id })}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.logo && <img src={p.logo} alt="" />}
                    {p.nombre}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="hoja-acciones">
          <button
            className="boton boton-secundario"
            onClick={() =>
              setF({ modo: f.modo, tipo: f.tipo })
            }
          >
            Limpiar
          </button>
          <button
            className="boton"
            onClick={() =>
              onAplicar({
                genero: f.genero,
                anio: f.anio,
                proveedor: f.proveedor,
                puntajeMin: f.puntajeMin,
                capitulos: soloPelis ? undefined : f.capitulos,
                ocultarVistas: f.ocultarVistas,
              })
            }
          >
            Ver resultados
          </button>
        </div>
      </div>
    </div>
  );
}
