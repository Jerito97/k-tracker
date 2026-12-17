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

/** Tope "redondo" para el eje y, con 4 divisiones. */
function escala(max: number) {
  const pasos = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500];
  const paso = pasos.find((p) => p * 4 >= max) ?? Math.ceil(max / 4);
  return { tope: paso * 4, marcas: [4, 3, 2, 1, 0].map((i) => i * paso) };
}

/**
 * Barras mes a mes: horas vistas (por defecto) o títulos terminados. Tocar un
 * mes muestra su detalle arriba del gráfico.
 */
export function GraficoMeses({ meses, ultimos12 }: { meses: Mes[]; ultimos12: boolean }) {
  const [medida, setMedida] = useState<"horas" | "titulos">("horas");
  const valor = (m: Mes) => (medida === "horas" ? m.minutos / 60 : m.titulos);
  const conActividad = meses.filter((m) => m.minutos > 0 || m.titulos > 0);
  const [elegido, setElegido] = useState<string>(
    conActividad[conActividad.length - 1]?.mes ?? meses[meses.length - 1]?.mes
  );

  const max = Math.max(0, ...meses.map(valor));
  const { tope, marcas } = escala(Math.max(1, max));
  const mesMax = max > 0 ? meses.find((m) => valor(m) === max)?.mes : null;
  const sel = meses.find((m) => m.mes === elegido) ?? meses[meses.length - 1];
  const totalMin = meses.reduce((a, m) => a + m.minutos, 0);
  const totalTit = meses.reduce((a, m) => a + m.titulos, 0);

  return (
    <div className="meses">
      <div className="meses-cabecera">
        <div className="segmentado" role="radiogroup" aria-label="Qué mostrar">
          {(
            [
              ["horas", "Horas"],
              ["titulos", "Títulos"],
            ] as const
          ).map(([v, label]) => (
            <button key={v} role="radio" aria-checked={medida === v} className={medida === v ? "on" : ""} onClick={() => setMedida(v)}>
              {label}
            </button>
          ))}
        </div>
        <span className="meses-total">
          {ultimos12 ? "Últimos 12 meses: " : "En el año: "}
          {medida === "horas" ? horasTexto(totalMin) : `${totalTit} ${totalTit === 1 ? "título" : "títulos"}`}
        </span>
      </div>

      {sel && (
        <p className="meses-detalle" aria-live="polite">
          <strong>
            {LARGOS[nMes(sel.mes)]} {sel.mes.slice(0, 4)}
          </strong>
          {" · "}
          {horasTexto(sel.minutos)} · {sel.titulos} {sel.titulos === 1 ? "título terminado" : "títulos terminados"}
        </p>
      )}

      <div className="grafico grafico-meses" aria-hidden="true">
        <div className="grafico-eje">
          {marcas.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
        <div className="grafico-area">
          <div className="grafico-grilla">
            {marcas.map((m) => (
              <span key={m} />
            ))}
          </div>
          <div className="columnas">
            {meses.map((m, i) => {
              const v = valor(m);
              const enero = nMes(m.mes) === 0;
              return (
                <button
                  key={m.mes}
                  className={`columna${m.mes === sel?.mes ? " on" : ""}`}
                  onClick={() => setElegido(m.mes)}
                  tabIndex={-1}
                >
                  <span className="columna-pista">
                    <span className={`columna-barra${v === 0 ? " vacia" : ""}`} style={{ height: `${(v / tope) * 100}%` }}>
                      {m.mes === mesMax && (
                        <span className="columna-valor">
                          {medida === "horas" ? Math.round(v) : v}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="columna-label">
                    {CORTOS[nMes(m.mes)]}
                    {ultimos12 && (enero || i === 0) && <span className="columna-anio">{m.mes.slice(2, 4)}</span>}
                  </span>
                </button>
              );
            })}
          </div>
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
