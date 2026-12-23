"use client";

import { useState } from "react";

interface Mes {
  mes: string; // YYYY-MM
  minutos: number;
  titulos: number;
}

const CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const LARGOS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

const nMes = (m: string) => Number(m.slice(5, 7)) - 1;

function horasTexto(min: number) {
  const h = min / 60;
  if (min === 0) return "0 h";
  if (h < 1) return `${min} min`;
  return `${h >= 10 ? Math.round(h) : h.toLocaleString("es-AR", { maximumFractionDigits: 1 })} h`;
}

/**
 * Barras mes a mes: horas vistas (por defecto) o títulos terminados. Tocar un
 * mes muestra su detalle debajo del gráfico.
 */
export function GraficoMeses({ meses, ultimos12 }: { meses: Mes[]; ultimos12: boolean }) {
  const [medida, setMedida] = useState<"horas" | "titulos">("horas");
  const valor = (m: Mes) => (medida === "horas" ? m.minutos / 60 : m.titulos);
  const max = Math.max(0, ...meses.map(valor));
  const mesMax = max > 0 ? meses.find((m) => valor(m) === max)?.mes : null;
  // Hasta que toque otro, muestra el mes récord.
  const [elegido, setElegido] = useState<string | null>(null);
  const sel = meses.find((m) => m.mes === (elegido ?? mesMax)) ?? meses[meses.length - 1];

  return (
    <div className="meses">
      <div className="barras" aria-hidden="true">
        {meses.map((m, i) => {
          const v = valor(m);
          return (
            <button
              key={m.mes}
              className={`barra-mes${m.mes === sel?.mes ? " on" : ""}`}
              onClick={() => setElegido(m.mes)}
              tabIndex={-1}
            >
              <span className="barra-mes-pista">
                <span style={{ height: max > 0 ? `${(v / max) * 100}%` : 0 }} />
              </span>
              <span className="barra-mes-label">
                {CORTOS[nMes(m.mes)]}
                {ultimos12 && (nMes(m.mes) === 0 || i === 0) && <small>{m.mes.slice(0, 4)}</small>}
              </span>
            </button>
          );
        })}
      </div>

      <div className="meses-pie">
        {sel && (
          <p aria-live="polite">
            <strong>
              {LARGOS[nMes(sel.mes)]}
              {sel.mes === mesMax ? ", tu récord" : ""}
            </strong>
            {horasTexto(sel.minutos)} y {sel.titulos} {sel.titulos === 1 ? "título terminado" : "títulos terminados"}
          </p>
        )}
        <div className="segmentado" role="radiogroup" aria-label="Qué mostrar">
          {(
            [
              ["horas", "Horas"],
              ["titulos", "Títulos"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              role="radio"
              aria-checked={medida === v}
              className={medida === v ? "on" : ""}
              onClick={() => {
                setMedida(v);
                setElegido(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* La misma información en una tabla, para lectores de pantalla. */}
      <table className="solo-lectores">
        <caption>{medida === "horas" ? "Horas vistas por mes" : "Títulos terminados por mes"}</caption>
        <thead>
          <tr>
            <th>Mes</th>
            <th>Horas</th>
            <th>Títulos terminados</th>
          </tr>
        </thead>
        <tbody>
          {meses.map((m) => (
            <tr key={m.mes}>
              <td>
                {LARGOS[nMes(m.mes)]} {m.mes.slice(0, 4)}
              </td>
              <td>{horasTexto(m.minutos)}</td>
              <td>{m.titulos}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
