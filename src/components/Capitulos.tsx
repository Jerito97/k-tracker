"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Episodio } from "@/lib/types";
import { cuandoFue, fechaCorta } from "@/lib/fechas";
import { marcar } from "./acciones";
import { IconoCampana, IconoCheck, IconoFlecha, IconoPlay } from "./Iconos";

interface Props {
  tvId: number;
  episodios: Episodio[];
  vistos: string[];
  hoy: string;
}

const clave = (e: { temporada: number; episodio: number }) => `${e.temporada}-${e.episodio}`;

export function Capitulos({ tvId, episodios, vistos: vistosIniciales, hoy }: Props) {
  const router = useRouter();
  const [vistos, setVistos] = useState(() => new Set(vistosIniciales));
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const fila = useRef<HTMLOListElement>(null);

  const ordenados = useMemo(
    () => [...episodios].sort((a, b) => a.temporada - b.temporada || a.episodio - b.episodio),
    [episodios]
  );
  const temporadas = useMemo(() => [...new Set(ordenados.map((e) => e.temporada))], [ordenados]);

  const salio = (e: Episodio) => !!e.fecha && e.fecha <= hoy;
  const siguiente = ordenados.find((e) => !vistos.has(clave(e)));
  const emitidosSinVer = ordenados.filter((e) => salio(e) && !vistos.has(clave(e)));
  const proximo = ordenados.find((e) => !salio(e));
  const siguienteSalio = !!siguiente && salio(siguiente);

  const [temporada, setTemporada] = useState<number>(() => siguiente?.temporada ?? temporadas[0] ?? 1);

  // Lleva la fila de capítulos hasta el siguiente a ver.
  const llevarAlSiguiente = (suave = true) => {
    const el = fila.current?.querySelector<HTMLElement>(".cap-chip.siguiente");
    if (el && fila.current) {
      fila.current.scrollTo({ left: el.offsetLeft - 20, behavior: suave ? "smooth" : "auto" });
    }
  };
  useEffect(() => {
    llevarAlSiguiente(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [temporada]);

  const aplicar = async (lista: Episodio[], visto: boolean) => {
    if (lista.length === 0) return;
    const antes = new Set(vistos);
    const despues = new Set(vistos);
    for (const e of lista) (visto ? despues.add(clave(e)) : despues.delete(clave(e)));
    setVistos(despues);
    setError(null);
    try {
      await marcar(tvId, lista.map(({ temporada, episodio }) => ({ temporada, episodio })), visto);
      startTransition(() => router.refresh());
    } catch (e) {
      setVistos(antes);
      setError(e instanceof Error ? e.message : "Error");
    }
  };

  if (ordenados.length === 0) {
    return (
      <section className="ficha-seccion">
        <h2 className="seccion-h">Capítulos</h2>
        <p className="nota-chica">Todavía no hay capítulos cargados en TMDB.</p>
      </section>
    );
  }

  const deEstaTemporada = ordenados.filter((e) => e.temporada === temporada);
  const emitidosTemporada = deEstaTemporada.filter(salio);
  const vistosTemporada = deEstaTemporada.filter((e) => vistos.has(clave(e))).length;
  const ultimoSinVer = emitidosSinVer[emitidosSinVer.length - 1];
  const n = emitidosSinVer.length;

  return (
    <>
      {n > 0 && ultimoSinVer?.fecha && (
        <button
          className="alerta"
          onClick={() => {
            if (siguiente) setTemporada(siguiente.temporada);
            requestAnimationFrame(() => llevarAlSiguiente());
            fila.current?.scrollIntoView({ behavior: "smooth", block: "center" });
          }}
        >
          <IconoCampana className="alerta-icono" />
          <span className="alerta-texto">
            <strong>
              {n} {n === 1 ? "capítulo nuevo sin ver" : "capítulos nuevos sin ver"}
            </strong>
            <span>
              {n === 1 ? "Se estrenó" : "El último se estrenó"} {cuandoFue(ultimoSinVer.fecha)}.
            </span>
          </span>
          <IconoFlecha className="alerta-flecha" />
        </button>
      )}

      <section className="ficha-seccion capitulos">
        <div className="seccion-fila">
          <h2 className="seccion-h">Capítulos</h2>
          <span className="seccion-extra">{ordenados.length} en total</span>
        </div>

        {temporadas.length > 1 && (
          <div className="temporadas" role="tablist">
            {temporadas.map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={t === temporada}
                className={`pill${t === temporada ? " on" : ""}`}
                onClick={() => setTemporada(t)}
              >
                Temporada {t}
              </button>
            ))}
          </div>
        )}

        <ol className="cap-fila" ref={fila} aria-label={`Capítulos de la temporada ${temporada}`}>
          {deEstaTemporada.map((e) => {
            const visto = vistos.has(clave(e));
            const yaSalio = salio(e);
            const esSiguiente = siguiente && clave(siguiente) === clave(e);
            const fecha = e.fecha ? (yaSalio ? fechaCorta(e.fecha, true) : `sale el ${fechaCorta(e.fecha, true)}`) : "sin fecha";
            return (
              <li key={clave(e)}>
                <button
                  className={`cap-chip${visto ? " visto" : ""}${esSiguiente ? " siguiente" : ""}${yaSalio ? "" : " futuro"}${yaSalio && !visto ? " pendiente" : ""}`}
                  aria-pressed={visto}
                  aria-label={`Capítulo ${e.episodio}, ${e.nombre}, ${fecha}${visto ? ", visto" : ""}`}
                  title={`${e.nombre} · ${fecha}`}
                  onClick={() => aplicar([e], !visto)}
                >
                  <span lang="ko">{e.episodio}화</span>
                  {visto ? (
                    <IconoCheck className="cap-icono" />
                  ) : esSiguiente && yaSalio ? (
                    <IconoPlay className="cap-icono" />
                  ) : (
                    <span className="cap-fecha">{e.fecha && !yaSalio ? fechaCorta(e.fecha, true) : " "}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>

        {siguiente ? (
          <>
            <button
              className="boton boton-ancho boton-grande"
              disabled={!siguienteSalio}
              onClick={() => {
                setTemporada(siguiente.temporada);
                aplicar([siguiente], true);
              }}
            >
              <IconoPlay className="boton-icono-svg" />
              <span>
                {siguienteSalio
                  ? `Marcar siguiente capítulo (${siguiente.episodio}화)`
                  : `Al día · el próximo sale el ${fechaCorta(siguiente.fecha, true) || "(sin fecha)"}`}
              </span>
            </button>
            <p className="cap-detalle">
              {temporadas.length > 1 ? `T${siguiente.temporada} · ` : ""}
              {siguiente.episodio}화 · {siguiente.nombre}
              {siguiente.fecha ? ` · ${fechaCorta(siguiente.fecha)}` : ""}
              {siguiente.duracion ? ` · ${siguiente.duracion} min` : ""}
            </p>
            {siguiente.resumen && (
              <SinSpoilers key={clave(siguiente)} texto={siguiente.resumen} enIngles={siguiente.resumenEnIngles} />
            )}
          </>
        ) : (
          <p className="al-dia">¡Viste todos los capítulos!</p>
        )}

        {proximo && siguienteSalio && (
          <p className="nota-chica">
            Próximo en salir: {proximo.episodio}화{proximo.fecha ? ` · ${fechaCorta(proximo.fecha, true)}` : ""}
          </p>
        )}

        <div className="checklist-acciones">
          <span className="nota-chica">
            Temporada {temporada}: {vistosTemporada}/{deEstaTemporada.length} vistos
          </span>
          {vistosTemporada < emitidosTemporada.length ? (
            <button className="link" onClick={() => aplicar(emitidosTemporada.filter((e) => !vistos.has(clave(e))), true)}>
              Marcar todo lo emitido
            </button>
          ) : vistosTemporada > 0 ? (
            <button
              className="link link-tenue"
              onClick={() =>
                window.confirm(`¿Desmarco los ${vistosTemporada} capítulos de la temporada ${temporada}?`) &&
                aplicar(deEstaTemporada.filter((e) => vistos.has(clave(e))), false)
              }
            >
              Desmarcar temporada
            </button>
          ) : null}
        </div>

        {error && <p className="error">{error}</p>}
      </section>
    </>
  );
}

/** Sinopsis del próximo capítulo, tapada hasta que la toco (puede tener spoilers). */
function SinSpoilers({ texto, enIngles }: { texto: string; enIngles: boolean }) {
  const [ver, setVer] = useState(false);
  return (
    <div className={`sin-spoilers${ver ? " visible" : ""}`}>
      <p className="sin-spoilers-texto" lang={enIngles ? "en" : "es"} aria-hidden={!ver}>
        {texto}
      </p>
      {ver ? (
        enIngles && <p className="nota-chica">Sinopsis en inglés.</p>
      ) : (
        <button className="sin-spoilers-boton" onClick={() => setVer(true)}>
          Ver de qué trata (puede tener spoilers)
        </button>
      )}
    </div>
  );
}
