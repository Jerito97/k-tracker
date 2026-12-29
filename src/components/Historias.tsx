"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ResumenAnual } from "@/lib/resumen";
import { decimal } from "@/lib/fechas";
import { tamano } from "@/lib/imagenes";
import { IconoCompartir, IconoX } from "./Iconos";

/** Apretar más que esto es dejar apretado (pausa), no tocar. */
const TOQUE_MS = 280;
const n = (x: number) => x.toLocaleString("es-AR");
const lista = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`);

interface Historia {
  clave: string;
  color: string;
  contenido: React.ReactNode;
}

/** El resumen del año, en pantallas que avanzan solas o al tocar. La última es el ticket para compartir. */
export function Historias({ r }: { r: ResumenAnual }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const desde = useRef(0);
  const ticket = useTicket(r.anio);
  const historias = useMemo(() => armar(r), [r]);
  const total = historias.length + 1;
  const ultima = i === total - 1;

  const ir = useCallback((d: number) => setI((x) => Math.min(total - 1, Math.max(0, x + d))), [total]);
  const cerrar = useCallback(() => router.push("/perfil"), [router]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") ir(1);
      else if (e.key === "ArrowLeft") ir(-1);
      else if (e.key === "Escape") cerrar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [ir, cerrar]);

  const soltar = (e: React.PointerEvent) => {
    setPausa(false);
    if (!desde.current || Date.now() - desde.current > TOQUE_MS) return;
    desde.current = 0;
    const caja = e.currentTarget.getBoundingClientRect();
    ir(e.clientX - caja.left < caja.width * 0.3 ? -1 : 1);
  };

  const actual = historias[i];
  return (
    <main className={`historias${pausa ? " en-pausa" : ""}`} aria-label={`Tu ${r.anio}`}>
      <div className="historias-barras" aria-hidden="true">
        {Array.from({ length: total }, (_, j) => (
          <span key={j} className={j < i ? "lista" : j === i ? "va" : ""}>
            <i onAnimationEnd={j === i && !ultima ? () => ir(1) : undefined} />
          </span>
        ))}
      </div>
      <button className="historias-cerrar" onClick={cerrar} aria-label="Cerrar">
        <IconoX />
      </button>

      {ultima ? (
        <section key="ticket" className="historia h-vino h-ticket">
          <Ticket {...ticket} anio={r.anio} volver={() => setI(0)} atras={() => ir(-1)} />
        </section>
      ) : (
        <section
          key={actual.clave}
          className={`historia ${actual.color} es-${actual.clave}`}
          aria-live="polite"
          onPointerDown={() => {
            desde.current = Date.now();
            setPausa(true);
          }}
          onPointerUp={soltar}
          onPointerCancel={() => {
            desde.current = 0;
            setPausa(false);
          }}
          onContextMenu={(e) => e.preventDefault()}
        >
          {actual.contenido}
        </section>
      )}
    </main>
  );
}

/* --------------------------------------------------------------- pantallas */

function Poster({ src, t = "w342" }: { src: string | null; t?: "w342" | "w780" }) {
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={tamano(src, t) ?? ""} alt="" draggable={false} /> : <span className="h-sin-poster" />;
}

function armar(r: ResumenAnual): Historia[] {
  const hs: (Historia | false | null)[] = [
    {
      clave: "inicio",
      color: "h-vino",
      contenido: (
        <>
          <div className="h-pared" aria-hidden="true">
            {[0, 1, 2].map((c) => {
              const col = r.posters.filter((_, j) => j % 3 === c);
              return (
                <div key={c}>
                  {[...col, ...col].map((p, j) => (
                    <Poster key={j} src={p} />
                  ))}
                </div>
              );
            })}
          </div>
          <div className="h-abajo">
            <p>{r.nombre}, así fue</p>
            <h1 className="h-gigante">tu {r.anio}</h1>
            <p className="h-ko" lang="ko">
              {r.anio}년 결산
            </p>
          </div>
        </>
      ),
    },
    {
      clave: "total",
      color: "h-mandarina",
      contenido: (
        <div className="h-centro">
          <p>Llegaste al final de</p>
          <p className="h-numero">
            <Contador hasta={r.total} />
          </p>
          <h2>historias</h2>
          <p>
            {[
              r.series > 0 && `${r.series} ${r.series === 1 ? "serie" : "series"}`,
              r.pelis > 0 && `${r.pelis} ${r.pelis === 1 ? "película" : "películas"}`,
            ]
              .filter(Boolean)
              .join(" y ")}
            {r.capitulos > 0 && `. Son ${n(r.capitulos)} capítulos, uno atrás del otro.`}
          </p>
        </div>
      ),
    },
    r.horas > 0 && {
      clave: "horas",
      color: "h-noche",
      contenido: (
        <>
          <Tazones />
          <div className="h-abajo">
            <h2 className="h-gigante">
              <Contador hasta={r.horas} /> {r.horas === 1 ? "hora" : "horas"}
            </h2>
            <p>
              En ese tiempo se cocinan <strong>{n(r.ramyeon)} ramyeon</strong>. Esperemos que alguno te hayas hecho.
            </p>
          </div>
        </>
      ),
    },
    r.mes && {
      clave: "mes",
      color: "h-jade",
      contenido: (
        <>
          <div className={`h-abanico de-${r.mes.posters.length}`}>
            {r.mes.posters.map((p) => (
              <Poster key={p} src={p} />
            ))}
          </div>
          <div className="h-abajo">
            <p>No saliste mucho en</p>
            <h2 className="h-gigante">{r.mes.nombre}</h2>
            <p>Terminaste {r.mes.cantidad}. Ningún otro mes le ganó.</p>
          </div>
        </>
      ),
    },
    r.generos.length > 1 && {
      clave: "generos",
      color: "h-rosa",
      contenido: (
        <div className="h-centro">
          <p>{r.anio} tuvo gusto a</p>
          <ol className="h-generos">
            {r.generos.map((g) => (
              <li key={g.nombre}>
                {g.nombre} <small>{g.cantidad}</small>
              </li>
            ))}
          </ol>
        </div>
      ),
    },
    r.cara && {
      clave: "cara",
      color: "h-noche",
      contenido: (
        <>
          <div className="h-lleno">
            {r.cara.foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.cara.foto.replace(/\/t\/p\/w\d+\//, "/t/p/h632/")} alt="" draggable={false} />
            ) : <span className="h-letra">{r.cara.nombre.charAt(0)}</span>}
          </div>
          <div className="h-abajo">
            <p>La cara de tu año</p>
            <h2 className="h-gigante">{r.cara.nombre}</h2>
            <p>
              {r.cara.titulos.length > 3
                ? `En ${r.cara.titulos.length} de las que viste, entre ellas ${lista(r.cara.titulos.slice(0, 2))}.`
                : `En ${lista(r.cara.titulos)}.`}
            </p>
          </div>
        </>
      ),
    },
    r.contramano && {
      clave: "contramano",
      color: "h-manteca",
      contenido: (
        <div className="h-centro">
          <p>{r.contramano.nota > r.contramano.tmdb ? "La defendiste contra el mundo" : r.contramano.tmdb >= 7.5 ? "A todos les encantó. A vos no" : "Al resto le gustó más que a vos"}</p>
          <div className="h-carta">
            <Poster src={r.contramano.poster} />
          </div>
          <h2>{r.contramano.titulo}</h2>
          <div className="h-duelo">
            <span>
              <b>{r.contramano.nota}</b>vos
            </span>
            <span>
              <b>{decimal(r.contramano.tmdb)}</b>el resto
            </span>
          </div>
        </div>
      ),
    },
    r.amistad && {
      clave: "amistad",
      color: "h-mandarina",
      contenido: (
        <div className="h-centro">
          <h2 className="h-dupla">
            Vos <i>y</i> {r.amistad.nombre}
          </h2>
          <p>
            De lo que terminaste, {r.amistad.nombre} también vio <strong>{r.amistad.comunes}</strong>.
            {r.amistad.parecidas > 0 && ` En ${r.amistad.parecidas} pusieron casi la misma nota.`}
          </p>
          {r.amistad.favorita && (
            <>
              <div className="h-carta">
                <Poster src={r.amistad.favorita.poster} />
              </div>
              <p>
                <strong>{r.amistad.favorita.titulo}</strong> fue la favorita compartida.
              </p>
            </>
          )}
        </div>
      ),
    },
    {
      clave: "tipo",
      color: "h-vino",
      contenido: (
        <div className="h-centro">
          <p>Después de todo eso, queda claro. Lo tuyo es</p>
          <p className="h-sello" lang="ko">
            {r.tipo.ko}
          </p>
          <h2>{r.tipo.nombre}</h2>
          <p>{r.tipo.frase}</p>
        </div>
      ),
    },
    r.top.length > 2 && {
      clave: "top",
      color: "h-jade",
      contenido: (
        <div className="h-centro">
          <h2>Casi casi</h2>
          <ol className="h-top" reversed start={r.top.length}>
            {r.top
              .slice(1)
              .reverse()
              .map((t, j) => (
                <li key={`${t.media}:${t.id}`} style={{ animationDelay: `${0.3 + j * 0.45}s` }}>
                  <b>{r.top.length - j}</b>
                  <Poster src={t.poster} />
                  <span>{t.titulo}</span>
                  <em>{t.nota}</em>
                </li>
              ))}
          </ol>
        </div>
      ),
    },
    r.top[0] && {
      clave: "uno",
      color: "h-noche",
      contenido: (
        <>
          <div className="h-lleno">
            <Poster src={r.top[0].poster} t="w780" />
          </div>
          <div className="h-abajo">
            <p>Y la número uno es</p>
            <h2 className="h-gigante">{r.top[0].titulo}</h2>
            {r.top[0].ko && (
              <p className="h-ko" lang="ko">
                {r.top[0].ko}
              </p>
            )}
            <p>Le pusiste {r.top[0].nota}.</p>
          </div>
        </>
      ),
    },
  ];
  return hs.filter((h): h is Historia => Boolean(h));
}

function Contador({ hasta }: { hasta: number }) {
  const [v, setV] = useState(hasta);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0;
    const t0 = performance.now();
    const paso = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 1300));
      setV(Math.round(hasta * (1 - (1 - p) ** 4)));
      if (p < 1) id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [hasta]);
  return <>{n(v)}</>;
}

/** Una mesa llena de tazones que se van sirviendo. */
function Tazones() {
  return (
    <div className="h-tazones" aria-hidden="true">
      {Array.from({ length: 20 }, (_, j) => (
        <svg key={j} viewBox="0 0 64 64" style={{ animationDelay: `${(j % 7) * 0.09 + Math.floor(j / 4) * 0.08}s` }}>
          <path className="humo" d="M24 20c-4-5 4-7 0-13M34 20c-4-5 4-7 0-13" />
          <path className="taza" d="M6 30h52c0 14-9 24-19 26H25C15 54 6 44 6 30Z" />
          <path className="fideos" d="M12 30c2-6 7-6 9 0 2-7 8-7 10 0 2-7 8-7 10 0 2-6 8-6 11 0Z" />
        </svg>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ ticket */

interface EstadoTicket {
  url: string | null;
  archivo: File | null;
  error: boolean;
  reintentar: () => void;
}

/** Se arma mientras miro las historias, así al final compartir es inmediato. */
function useTicket(anio: number): EstadoTicket {
  const [t, setT] = useState<{ url: string; archivo: File } | null>(null);
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    let cancelado = false;
    let url: string | null = null;
    setError(false);
    fetch(`/api/resumen/${anio}?v=${Date.now()}`)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => {
        if (cancelado) return;
        url = URL.createObjectURL(blob);
        setT({ url, archivo: new File([blob], `ramyeon-${anio}.png`, { type: "image/png" }) });
      })
      .catch(() => !cancelado && setError(true));
    return () => {
      cancelado = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [anio, intento]);
  return { url: t?.url ?? null, archivo: t?.archivo ?? null, error, reintentar: () => setIntento((x) => x + 1) };
}

function Ticket({ url, archivo, error, reintentar, anio, volver, atras }: EstadoTicket & { anio: number; volver: () => void; atras: () => void }) {
  const puede = archivo && navigator.canShare?.({ files: [archivo] });
  const compartir = async () => {
    try {
      await navigator.share({ files: [archivo!] });
    } catch {
      /* cancelado */
    }
  };
  return (
    <>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={`Mi ${anio} en Ramyeon, como el ticket de un restaurante`} className="h-ticket-img" />
      ) : (
        <button className="h-ticket-espera" onClick={error ? reintentar : undefined}>
          {error ? "No se pudo imprimir el ticket. Tocá para reintentar." : "Imprimiendo la cuenta…"}
        </button>
      )}
      <button className="h-zona-atras" onClick={atras} aria-label="Anterior" />
      <div className="h-ticket-botones">
        <button className="h-boton h-boton-suave" onClick={volver}>
          Ver de nuevo
        </button>
        {url && archivo ? (
          puede ? (
            <button className="h-boton" onClick={compartir}>
              <IconoCompartir /> Compartir
            </button>
          ) : (
            <a className="h-boton" href={url} download={archivo.name}>
              Descargar
            </a>
          )
        ) : (
          <button className="h-boton" disabled>
            Compartir
          </button>
        )}
      </div>
    </>
  );
}
