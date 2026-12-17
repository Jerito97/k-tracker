"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Episodio } from "@/lib/types";
import { fechaCorta } from "@/lib/fechas";
import { marcar } from "./acciones";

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

  const ordenados = useMemo(
    () => [...episodios].sort((a, b) => a.temporada - b.temporada || a.episodio - b.episodio),
    [episodios]
  );
  const temporadas = useMemo(() => [...new Set(ordenados.map((e) => e.temporada))], [ordenados]);

  const salio = (e: Episodio) => !!e.fecha && e.fecha <= hoy;
  const siguiente = ordenados.find((e) => !vistos.has(clave(e)));
  const emitidosSinVer = ordenados.filter((e) => salio(e) && !vistos.has(clave(e)));
  const proximo = ordenados.find((e) => !salio(e));

  const [temporada, setTemporada] = useState<number>(() => siguiente?.temporada ?? temporadas[0] ?? 1);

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
        <h2 className="seccion-h">Capítulos <span lang="ko">회차</span></h2>
        <p className="nota-chica">Todavía no hay capítulos cargados en TMDB.</p>
      </section>
    );
  }

  const deEstaTemporada = ordenados.filter((e) => e.temporada === temporada);
  const vistosTemporada = deEstaTemporada.filter((e) => vistos.has(clave(e))).length;
  const emitidosTemporada = deEstaTemporada.filter(salio);
  const totalVistos = ordenados.filter((e) => vistos.has(clave(e))).length;
  const siguienteSalio = siguiente && salio(siguiente);

  return (
    <section className="ficha-seccion">
      <h2 className="seccion-h">
        Capítulos <span lang="ko">회차</span>
        <span className="seccion-h-extra">
          {totalVistos}/{ordenados.length} vistos
        </span>
      </h2>

      {emitidosSinVer.length > 0 && (
        <div className="pendientes">
          <span className="pendientes-num">{emitidosSinVer.length}</span>
          <span>
            {emitidosSinVer.length === 1 ? "capítulo ya salió y no lo viste" : "capítulos ya salieron y no los viste"}
          </span>
        </div>
      )}

      {siguiente ? (
        <button
          className="boton boton-ancho"
          disabled={!siguienteSalio}
          onClick={() => {
            setTemporada(siguiente.temporada);
            aplicar([siguiente], true);
          }}
        >
          {siguienteSalio
            ? `Marcar siguiente · T${siguiente.temporada} Cap. ${siguiente.episodio}`
            : `Al día · el Cap. ${siguiente.episodio} sale el ${fechaCorta(siguiente.fecha, true) || "(sin fecha)"}`}
        </button>
      ) : (
        <p className="al-dia">¡Viste todos los capítulos!</p>
      )}

      {proximo && siguienteSalio && (
        <p className="nota-chica">
          Próximo en salir: T{proximo.temporada} Cap. {proximo.episodio}
          {proximo.fecha ? ` · ${fechaCorta(proximo.fecha, true)}` : ""}
        </p>
      )}

      {temporadas.length > 1 && (
        <div className="temporadas" role="tablist">
          {temporadas.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={t === temporada}
              className={`chip${t === temporada ? " on" : ""}`}
              onClick={() => setTemporada(t)}
            >
              Temporada {t}
            </button>
          ))}
        </div>
      )}

      <ol className="checklist">
        {deEstaTemporada.map((e) => {
          const visto = vistos.has(clave(e));
          const yaSalio = salio(e);
          return (
            <li key={clave(e)}>
              <label className={`cap${visto ? " visto" : ""}${yaSalio ? "" : " futuro"}${yaSalio && !visto ? " pendiente" : ""}`}>
                <input type="checkbox" checked={visto} onChange={() => aplicar([e], !visto)} />
                <span className="cap-num">{e.episodio}</span>
                <span className="cap-info">
                  <span className="cap-nombre">{e.nombre}</span>
                  <span className="cap-fecha">
                    {e.fecha ? (yaSalio ? fechaCorta(e.fecha) : `Sale el ${fechaCorta(e.fecha)}`) : "Sin fecha"}
                    {e.duracion ? ` · ${e.duracion} min` : ""}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ol>

      <div className="checklist-acciones">
        <span className="nota-chica">
          Temporada {temporada}: {vistosTemporada}/{deEstaTemporada.length}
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
  );
}
