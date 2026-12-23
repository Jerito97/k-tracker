"use client";

import { useEffect } from "react";
import { IconoCaret, IconoCheck, IconoChispa, IconoX } from "./Iconos";
import { CAPITULOS, PUNTAJES, TIPOS, type EstadoFiltros } from "@/lib/filtros";
import type { Proveedor } from "@/lib/types";

interface Props {
  filtros: EstadoFiltros;
  generos: string[];
  proveedores: Proveedor[];
  anios: number[];
  cambiar: (parcial: Partial<EstadoFiltros>) => void;
  cerrar: () => void;
}

/** Hoja que sube desde abajo con todos los filtros de Explorar. */
export function HojaFiltros({ filtros, generos, proveedores, anios, cambiar, cerrar }: Props) {
  const soloPelis = filtros.tipo === "movie";

  // Mientras está abierta, la página de atrás no se mueve; Escape la cierra.
  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && cerrar();
    window.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = antes;
      window.removeEventListener("keydown", tecla);
    };
  }, [cerrar]);

  const hayAlgo = Boolean(
    filtros.tipo !== "todo" ||
      filtros.genero ||
      filtros.anio ||
      filtros.proveedor ||
      filtros.puntajeMin ||
      filtros.capitulos ||
      filtros.ocultarVistas ||
      filtros.prometen,
  );

  return (
    <div className="hoja-velo" onClick={cerrar}>
      <div className="hoja" role="dialog" aria-modal="true" aria-label="Filtros" onClick={(e) => e.stopPropagation()}>
        <div className="hoja-agarre" aria-hidden="true" />
        <div className="hoja-cabeza">
          <h2 className="hoja-h">Filtros</h2>
          <button className="boton-icono" aria-label="Cerrar" onClick={cerrar}>
            <IconoX />
          </button>
        </div>

        <div className="hoja-tipo" role="radiogroup" aria-label="Tipo">
          {TIPOS.map((t) => (
            <button
              key={t.valor}
              role="radio"
              aria-checked={filtros.tipo === t.valor}
              className={filtros.tipo === t.valor ? "on" : ""}
              onClick={() => cambiar({ tipo: t.valor, ...(t.valor === "movie" ? { capitulos: undefined } : {}) })}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="hoja-filas">
          {filtros.modo !== "imprescindibles" && (
            <label className="hoja-fila">
              <span className="hoja-label hoja-prometen">
                <IconoChispa /> Solo las que prometen
              </span>
              <input
                type="checkbox"
                className="hoja-switch"
                checked={!!filtros.prometen}
                onChange={(e) => cambiar({ prometen: e.target.checked })}
              />
            </label>
          )}
          <Fila
            label="Género"
            valor={filtros.genero ?? ""}
            todos="Todos"
            opciones={generos.map((g) => ({ valor: g, label: g }))}
            onChange={(v) => cambiar({ genero: v || undefined })}
          />
          <Fila
            label="Año"
            valor={filtros.anio ? String(filtros.anio) : ""}
            todos="Cualquiera"
            opciones={anios.map((a) => ({ valor: String(a), label: String(a) }))}
            onChange={(v) => cambiar({ anio: v ? Number(v) : undefined })}
          />
          {proveedores.length > 0 && (
            <Fila
              label="Plataforma"
              valor={filtros.proveedor ? String(filtros.proveedor) : ""}
              todos="Todas (Argentina)"
              opciones={proveedores.map((p) => ({ valor: String(p.id), label: p.nombre }))}
              onChange={(v) => cambiar({ proveedor: v ? Number(v) : undefined })}
            />
          )}
          <Fila
            label="Puntaje TMDB"
            valor={filtros.puntajeMin ? String(filtros.puntajeMin) : ""}
            todos="Cualquiera"
            opciones={PUNTAJES.map((p) => ({ valor: String(p), label: `★ ${p} o más` }))}
            onChange={(v) => cambiar({ puntajeMin: v ? Number(v) : undefined })}
          />
          {!soloPelis && (
            <Fila
              label="Capítulos"
              valor={filtros.capitulos ?? ""}
              todos="Cualquier cantidad"
              opciones={CAPITULOS.map((c) => ({ valor: c.valor, label: c.label }))}
              onChange={(v) => cambiar({ capitulos: (v || undefined) as EstadoFiltros["capitulos"] })}
            />
          )}
          <label className="hoja-fila">
            <span className="hoja-label">Ocultar lo que ya vi</span>
            <input
              type="checkbox"
              className="hoja-switch"
              checked={!!filtros.ocultarVistas}
              onChange={(e) => cambiar({ ocultarVistas: e.target.checked })}
            />
          </label>
        </div>

        <div className="hoja-pie">
          <button
            className="boton boton-suave"
            disabled={!hayAlgo}
            onClick={() =>
              cambiar({
                tipo: "todo",
                genero: undefined,
                anio: undefined,
                proveedor: undefined,
                puntajeMin: undefined,
                capitulos: undefined,
                ocultarVistas: false,
                prometen: false,
              })
            }
          >
            Limpiar
          </button>
          <button className="boton" onClick={cerrar}>
            <IconoCheck className="boton-svg" /> Listo
          </button>
        </div>
      </div>
    </div>
  );
}

function Fila(p: {
  label: string;
  valor: string;
  todos: string;
  opciones: { valor: string; label: string }[];
  onChange: (v: string) => void;
}) {
  const elegido = p.opciones.find((o) => o.valor === p.valor)?.label;
  return (
    <label className="hoja-fila">
      <span className="hoja-label">{p.label}</span>
      <span className={`hoja-valor${elegido ? " on" : ""}`}>
        {elegido ?? p.todos}
        <IconoCaret className="pill-caret" />
      </span>
      <select value={p.valor} onChange={(e) => p.onChange(e.target.value)} aria-label={p.label}>
        <option value="">{p.todos}</option>
        {p.opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
