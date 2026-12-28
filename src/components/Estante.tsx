"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import type { Terminado } from "@/lib/perfil";
import { fechaCorta } from "@/lib/fechas";
import { tamano } from "@/lib/imagenes";
import { cambiarTerminado } from "./acciones";
import { IconoCaret, IconoCheck } from "./Iconos";
import { hrefTitulo } from "./PosterCard";

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
/** Con menos que esto en el mes, la mejor no va en grande: quedaría suelta. */
const MINIMO_GRANDE = 4;
/** La grande con cuatro al lado y dos filas más; si hay más (una carga de golpe), se despliegan. */
const A_LA_VISTA = 13;
/** Cuántas fechas guardo a la vez. */
const DE_A = 4;

const clave = (t: Terminado) => `${t.media}:${t.id}`;
const cuantas = (n: number) => `${n} ${n === 1 ? "vista" : "vistas"}`;

interface Mes {
  clave: string;
  nombre: string;
  titulos: Terminado[];
  /** La primera va en grande. */
  grande: boolean;
}

interface Anio {
  anio: string;
  total: number;
  meses: Mes[];
}

/** Años y meses, del más reciente al más viejo; lo que no tiene fecha queda al final. */
function agrupar(titulos: Terminado[]): Anio[] {
  const anios = new Map<string, Map<string, Terminado[]>>();
  for (const t of [...titulos].sort((a, b) => (b.dia ?? "").localeCompare(a.dia ?? ""))) {
    const anio = t.dia?.slice(0, 4) ?? "";
    const mes = t.dia?.slice(5, 7) ?? "";
    const meses = anios.get(anio) ?? new Map<string, Terminado[]>();
    meses.set(mes, [...(meses.get(mes) ?? []), t]);
    anios.set(anio, meses);
  }
  return [...anios].map(([anio, meses]) => ({
    anio,
    total: [...meses.values()].reduce((n, ts) => n + ts.length, 0),
    meses: [...meses].map(([mes, ts]) => {
      const mejor = ts.reduce((a, b) => ((b.nota ?? 0) > (a.nota ?? 0) ? b : a));
      const grande = ts.length >= MINIMO_GRANDE && mejor.nota != null;
      return {
        clave: `${anio}-${mes}`,
        nombre: mes ? MESES[Number(mes) - 1] : "Sin fecha",
        titulos: grande ? [mejor, ...ts.filter((t) => t !== mejor)] : ts,
        grande,
      };
    }),
  }));
}

/** Todo lo que terminé, en pósters, mes por mes. En "Corregir fechas" se eligen y se mueven juntos. */
export function Estante({ titulos: iniciales, hoy }: { titulos: Terminado[]; hoy: string }) {
  const router = useRouter();
  const [titulos, setTitulos] = useState(iniciales);
  const [abiertos, setAbiertos] = useState<Set<string>>(new Set());
  const [corrigiendo, setCorrigiendo] = useState(false);
  const [elegidos, setElegidos] = useState<Set<string>>(new Set());
  const [fecha, setFecha] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => setTitulos(iniciales), [iniciales]);

  const anios = useMemo(() => agrupar(titulos), [titulos]);

  const salir = () => {
    setCorrigiendo(false);
    setElegidos(new Set());
    setFecha("");
    setAviso(null);
  };

  const tocar = (t: Terminado) => {
    setAviso(null);
    setElegidos((antes) => {
      const s = new Set(antes);
      if (!s.delete(clave(t))) s.add(clave(t));
      return s;
    });
  };

  const guardar = async () => {
    const cola = titulos.filter((t) => elegidos.has(clave(t)));
    if (!fecha || cola.length === 0 || guardando) return;
    setGuardando(true);
    setAviso(null);
    const listos = new Set<string>();
    for (let i = 0; i < cola.length; i += DE_A) {
      const tanda = cola.slice(i, i + DE_A);
      const r = await Promise.allSettled(tanda.map((t) => cambiarTerminado(t.media, t.id, fecha)));
      r.forEach((x, j) => x.status === "fulfilled" && listos.add(clave(tanda[j])));
    }
    const fallaron = cola.length - listos.size;
    setTitulos((ts) => ts.map((t) => (listos.has(clave(t)) ? { ...t, dia: fecha } : t)));
    // Las que no se pudieron guardar quedan elegidas, para reintentar.
    setElegidos(new Set(cola.map(clave).filter((k) => !listos.has(k))));
    setAviso(
      fallaron > 0
        ? `No se ${fallaron === 1 ? "pudo guardar 1" : `pudieron guardar ${fallaron}`}. Probá de nuevo.`
        : `Listo, ${listos.size === 1 ? "quedó" : "quedaron"} en ${MESES[Number(fecha.slice(5, 7)) - 1].toLowerCase()} de ${fecha.slice(0, 4)}.`,
    );
    if (fallaron === 0) setFecha("");
    setGuardando(false);
    if (listos.size > 0) startTransition(() => router.refresh());
  };

  return (
    <section className={`estante${corrigiendo ? " corrigiendo" : ""}`}>
      {anios.map(({ anio, total, meses }, i) => (
        <div key={anio || "sin"} id={`anio-${anio}`} className="estante-anio">
          <header className="estante-cabeza">
            {anio && (
              <label className="estante-salto">
                <h2>{anio}</h2>
                <span>{cuantas(total)}</span>
                {anios.length > 1 && (
                  <>
                    <IconoCaret className="pill-caret" />
                    <select
                      aria-label="Ir a otro año"
                      value={anio}
                      onChange={(e) => document.getElementById(`anio-${e.target.value}`)?.scrollIntoView({ behavior: "smooth" })}
                    >
                      {anios.map((a) => (
                        <option key={a.anio} value={a.anio}>
                          {a.anio || "Sin fecha"}
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </label>
            )}
            {i === 0 && !corrigiendo && (
              <button className="estante-corregir" onClick={() => setCorrigiendo(true)}>
                Corregir fechas
              </button>
            )}
          </header>
          {i === 0 && corrigiendo && (
            <p className="perfil-frase">Tocá las que tengan mal la fecha y elegí abajo cuándo las terminaste.</p>
          )}

          {meses.map((m) => {
            const todas = corrigiendo || abiertos.has(m.clave) || m.titulos.length <= A_LA_VISTA + 1;
            return (
              <div key={m.clave} className="estante-mes">
                <div className="estante-mes-h">
                  <h3>{m.nombre}</h3>
                  <span>{cuantas(m.titulos.length)}</span>
                </div>
                <ul className="estante-pared">
                  {(todas ? m.titulos : m.titulos.slice(0, A_LA_VISTA)).map((t, j) => (
                    <Pieza
                      key={clave(t)}
                      t={t}
                      grande={m.grande && j === 0}
                      elegida={elegidos.has(clave(t))}
                      alElegir={corrigiendo ? () => tocar(t) : undefined}
                    />
                  ))}
                </ul>
                {!todas && (
                  <button className="estante-corregir" onClick={() => setAbiertos((s) => new Set(s).add(m.clave))}>
                    Ver las otras {m.titulos.length - A_LA_VISTA}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ))}

      {corrigiendo && (
        <div className="estante-barra">
          <p aria-live="polite">
            {aviso ?? (elegidos.size === 0 ? "Ninguna elegida" : `${elegidos.size} ${elegidos.size === 1 ? "elegida" : "elegidas"}`)}
          </p>
          <div>
            <button className="boton boton-suave" onClick={salir} disabled={guardando}>
              Salir
            </button>
            <label className={`boton boton-suave con-select${elegidos.size === 0 ? " apagado" : ""}`}>
              {fecha ? fechaCorta(fecha) : "Elegir fecha"}
              <input
                type="date"
                value={fecha}
                min="1990-01-01"
                max={hoy}
                disabled={elegidos.size === 0 || guardando}
                aria-label="Cuándo las terminé"
                onChange={(e) => {
                  setAviso(null);
                  setFecha(e.target.value);
                }}
              />
            </label>
            <button className="boton" onClick={guardar} disabled={!fecha || elegidos.size === 0 || guardando}>
              {guardando ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function Pieza({ t, grande, elegida, alElegir }: { t: Terminado; grande: boolean; elegida: boolean; alElegir?: () => void }) {
  const contenido = (
    <>
      <span className="pieza-poster">
        {t.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={tamano(t.poster, grande ? "w342" : "w185") ?? ""} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="pieza-vacia">{t.titulo}</span>
        )}
        {elegida && (
          <span className="pieza-tilde">
            <IconoCheck />
          </span>
        )}
      </span>
      <span className="pieza-pie">
        <span className="pieza-titulo">{alElegir && t.dia ? fechaCorta(t.dia, true) : t.titulo}</span>
        {!alElegir && t.nota != null && <b aria-label={`Le puse ${t.nota}`}>{t.nota}</b>}
      </span>
    </>
  );
  return (
    <li className={`pieza${grande ? " pieza-grande" : ""}${elegida ? " elegida" : ""}`}>
      {alElegir ? (
        <button onClick={alElegir} aria-pressed={elegida} aria-label={`${t.titulo}${t.dia ? `, ${fechaCorta(t.dia)}` : ""}`}>
          {contenido}
        </button>
      ) : (
        <Link href={hrefTitulo(t.media, t.id)}>{contenido}</Link>
      )}
    </li>
  );
}
