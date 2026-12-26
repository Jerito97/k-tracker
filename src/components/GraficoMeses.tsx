"use client";

import Link from "next/link";
import { useState } from "react";
import type { MesPerfil } from "@/lib/perfil";
import { tamano } from "@/lib/imagenes";
import { hrefTitulo } from "./PosterCard";

const CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const LARGOS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
/** Dos filas de pósters; si terminé más (una carga de golpe), se cuentan aparte. */
const MAX_POSTERS = 8;

const nMes = (m: string) => Number(m.slice(5, 7)) - 1;

function horasTexto(min: number) {
  if (min === 0) return "Sin horas marcadas";
  if (min < 60) return `${min} min`;
  const h = min / 60;
  const n = h >= 10 ? String(Math.round(h)) : h.toLocaleString("es-AR", { maximumFractionDigits: 1 });
  return `${n} ${n === "1" ? "hora" : "horas"}`;
}

/** Barras con las horas de cada mes. Al tocar uno, aparece lo que terminé ese mes. */
export function GraficoMeses({ meses, ultimos12 }: { meses: MesPerfil[]; ultimos12: boolean }) {
  const max = Math.max(...meses.map((m) => m.minutos));
  // Abre en el último mes con algo.
  const ultimo = meses.filter((m) => m.minutos > 0 || m.terminados.length > 0).pop() ?? meses[meses.length - 1];
  const [elegido, setElegido] = useState(ultimo.mes);
  const sel = meses.find((m) => m.mes === elegido) ?? ultimo;
  const n = sel.terminados.length;

  return (
    <div className="meses">
      <div className="barras">
        {meses.map((m, i) => (
          <button
            key={m.mes}
            className={`barra-mes${m.mes === sel.mes ? " on" : ""}`}
            aria-pressed={m.mes === sel.mes}
            aria-label={`${LARGOS[nMes(m.mes)]} ${m.mes.slice(0, 4)}: ${horasTexto(m.minutos)}`}
            onClick={() => setElegido(m.mes)}
          >
            <span className="barra-mes-pista">
              <span style={{ height: max > 0 ? `${(m.minutos / max) * 100}%` : 0 }} />
            </span>
            <span className="barra-mes-label">
              {CORTOS[nMes(m.mes)]}
              {ultimos12 && (nMes(m.mes) === 0 || i === 0) && <small>{m.mes.slice(0, 4)}</small>}
            </span>
          </button>
        ))}
      </div>

      <p className="meses-pie" aria-live="polite">
        <strong>
          {LARGOS[nMes(sel.mes)]}
          {sel.minutos > 0 && sel.minutos === max ? ", tu récord" : ""}:
        </strong>{" "}
        {horasTexto(sel.minutos)}
        {n > 0 && ` y ${n} ${n === 1 ? "terminada" : "terminadas"}`}
      </p>
      {n > 0 && (
        <div className="meses-posters">
          {sel.terminados.slice(0, MAX_POSTERS).map((t) => (
            <Link key={`${t.media}:${t.id}`} href={hrefTitulo(t.media, t.id)} aria-label={t.titulo}>
              {t.poster ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={tamano(t.poster, "w185") ?? ""} alt="" loading="lazy" decoding="async" />
              ) : (
                <span>{t.titulo}</span>
              )}
            </Link>
          ))}
        </div>
      )}
      {n > MAX_POSTERS && <p className="nota-chica">Y {n - MAX_POSTERS} más.</p>}
    </div>
  );
}
