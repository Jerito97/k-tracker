"use client";

import { useState } from "react";
import type { Episodio } from "@/lib/types";
import { cuandoFue, fechaCorta } from "@/lib/fechas";
import { useVistos } from "./Vistos";

const COLUMNAS = 6;
/** Con más capítulos que estos muestro solo los de alrededor del que sigue. */
const MAXIMO = 36;

/** Todos los capítulos de la temporada a la vista; tocar uno lo marca o lo desmarca. */
export function Capitulos() {
  const { ordenados, visto, salio, siguiente, sinVer, aplicar } = useVistos();
  const temporadas = [...new Set(ordenados.map((e) => e.temporada))];
  const [elegida, setTemporada] = useState<number | null>(null);
  const [todos, setTodos] = useState(false);

  if (ordenados.length === 0) {
    return (
      <section className="ficha-seccion">
        <h2 className="seccion-h">Capítulos</h2>
        <p className="nota-chica">Todavía no hay capítulos cargados en TMDB.</p>
      </section>
    );
  }

  // Sin elegir ninguna, sigo la temporada del capítulo que toca (o la última, si las vi todas).
  const temporada = elegida ?? siguiente?.temporada ?? temporadas[temporadas.length - 1];
  const deTemporada = ordenados.filter((e) => e.temporada === temporada);
  const emitidos = deTemporada.filter(salio);
  const vistosTemporada = deTemporada.filter(visto);
  const ultimo = sinVer[sinVer.length - 1];
  const proximo = ordenados.find((e) => !salio(e));

  let mostrados = deTemporada;
  if (!todos && deTemporada.length > MAXIMO) {
    const i = Math.max(0, siguiente ? deTemporada.indexOf(siguiente) : 0);
    const desde = Math.min(
      Math.max(0, (Math.floor(i / COLUMNAS) - 1) * COLUMNAS),
      Math.max(0, Math.ceil(deTemporada.length / COLUMNAS) * COLUMNAS - 24)
    );
    mostrados = deTemporada.slice(desde, desde + 24);
  }

  return (
    <section className="ficha-seccion">
      <div className="seccion-fila">
        <h2 className="seccion-h">{temporadas.length > 1 ? "Capítulos" : `Temporada ${temporada}`}</h2>
        <span className="seccion-extra">
          {vistosTemporada.length} de {deTemporada.length}
        </span>
      </div>

      {temporadas.length > 1 && (
        <div className="temporadas" role="tablist">
          {temporadas.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={t === temporada}
              className={`modo${t === temporada ? " on" : ""}`}
              onClick={() => {
                setTemporada(t);
                setTodos(false);
              }}
            >
              {temporadas.length > 4 ? `T${t}` : `Temporada ${t}`}
            </button>
          ))}
        </div>
      )}

      <ol className="caps" aria-label={`Capítulos de la temporada ${temporada}`}>
        {mostrados.map((e) => {
          const v = visto(e);
          const fecha = !e.fecha ? "sin fecha" : salio(e) ? fechaCorta(e.fecha, true) : `sale el ${fechaCorta(e.fecha, true)}`;
          return (
            <li key={`${e.temporada}-${e.episodio}`}>
              <button
                className={`cap${v ? " visto" : ""}${e === siguiente ? " siguiente" : ""}${salio(e) ? "" : " futuro"}`}
                aria-pressed={v}
                aria-label={`Capítulo ${e.episodio}, ${e.nombre}, ${fecha}${v ? ", visto" : ""}`}
                onClick={() => aplicar([e], !v)}
              >
                {e.episodio}
              </button>
            </li>
          );
        })}
      </ol>
      {mostrados.length < deTemporada.length && (
        <button className="link" onClick={() => setTodos(true)}>
          Ver los {deTemporada.length} capítulos
        </button>
      )}

      <p className="caps-nota">
        {[
          sinVer.length > 0 &&
            ultimo?.fecha &&
            `${sinVer.length} sin ver, ${sinVer.length === 1 ? "salió" : "el último salió"} ${cuandoFue(ultimo.fecha)}`,
          proximo && `El ${proximo.episodio} sale ${proximo.fecha ? `el ${fechaCorta(proximo.fecha, true)}` : "sin fecha todavía"}`,
          !siguiente && "Viste todos los capítulos",
        ]
          .filter(Boolean)
          .join(". ")}
        .
      </p>

      {vistosTemporada.length < emitidos.length ? (
        <button className="link" onClick={() => aplicar(emitidos.filter((e) => !visto(e)), true)}>
          Marcar todo lo emitido
        </button>
      ) : vistosTemporada.length > 0 ? (
        <button
          className="link link-tenue"
          onClick={() =>
            window.confirm(`¿Desmarco los ${vistosTemporada.length} capítulos de la temporada ${temporada}?`) &&
            aplicar(vistosTemporada, false)
          }
        >
          Desmarcar temporada
        </button>
      ) : null}

      {siguiente?.resumen && <SinSpoilers key={`${siguiente.temporada}-${siguiente.episodio}`} e={siguiente} />}
    </section>
  );
}

/** Sinopsis del próximo capítulo, tapada hasta que la toco (puede tener spoilers). */
function SinSpoilers({ e }: { e: Episodio }) {
  const [ver, setVer] = useState(false);
  if (!ver) {
    return (
      <button className="spoiler-boton" onClick={() => setVer(true)}>
        <span>De qué trata el capítulo {e.episodio}</span>
        <small>Puede tener spoilers</small>
      </button>
    );
  }
  return (
    <div className="spoiler-texto">
      <strong>
        {e.episodio}. {e.nombre}
      </strong>
      <p lang={e.resumenEnIngles ? "en" : "es"}>{e.resumen}</p>
      <small>
        {[fechaCorta(e.fecha), e.duracion && `${e.duracion} min`, e.resumenEnIngles && "Sinopsis en inglés"]
          .filter(Boolean)
          .join(" · ")}
      </small>
    </div>
  );
}
