"use client";

import type { ReactNode } from "react";
import { IconoCaret } from "./Iconos";

interface DesplegableProps {
  label: string;
  valor: string;
  /** Texto a mostrar cuando hay un valor elegido (por defecto, el label de la opción). */
  texto?: string | null;
  opciones: { valor: string; label: string }[];
  todos: string;
  onChange: (v: string) => void;
  /** Ícono en lugar de la flechita (ej: la del orden). */
  icono?: ReactNode;
}

/** Píldora con un <select> nativo encima: en el iPhone abre la rueda de opciones. */
export function Desplegable({ label, valor, texto, opciones, todos, onChange, icono }: DesplegableProps) {
  const elegido = valor ? texto ?? opciones.find((o) => o.valor === valor)?.label ?? valor : null;
  return (
    <label className={`pill-select${elegido ? " on" : ""}`}>
      <span>{elegido ?? label}</span>
      {icono ?? <IconoCaret className="pill-caret" />}
      <select value={valor} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        <option value="">{todos}</option>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
