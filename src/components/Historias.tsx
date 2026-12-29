"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Puntuada, ResumenAnual } from "@/lib/resumen";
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

/** El resumen del año, en pantallas que avanzan solas o al tocar. En la última se comparte. */
export function Historias({ r }: { r: ResumenAnual }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const desde = useRef(0);
  const laminas = useLaminas(r.anio);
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
          <Compartir {...laminas} anio={r.anio} volver={() => setI(0)} atras={() => ir(-1)} />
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
    ...podio("pelis", "Tus películas", "Tu película del año", r.pelis5),
    ...podio("series", "Tus series", "Tu serie del año", r.series5),
  ];
  return hs.filter((h): h is Historia => Boolean(h));
}

/** De la última a la segunda en una pantalla, y la primera en otra. */
function podio(clave: string, titulo: string, final: string, top: Puntuada[]): (Historia | false)[] {
  const [uno, ...resto] = top;
  if (!uno) return [];
  return [
    resto.length > 1 && {
      clave,
      color: clave === "pelis" ? "h-mandarina" : "h-jade",
      contenido: (
        <div className="h-centro">
          <h2>{titulo}</h2>
          <ol className="h-top">
            {[...resto].reverse().map((t, j) => (
              <li key={t.id} style={{ animationDelay: `${0.3 + j * 0.45}s` }}>
                <b>{top.length - j}</b>
                <Poster src={t.poster} />
                <span>{t.titulo}</span>
                <em>{t.nota}</em>
              </li>
            ))}
          </ol>
        </div>
      ),
    },
    {
      clave: `${clave}-uno`,
      color: clave === "pelis" ? "h-vino" : "h-noche",
      contenido: (
        <>
          <div className="h-lleno">
            <Poster src={uno.poster} t="w780" />
          </div>
          <div className="h-abajo">
            <p>{final}</p>
            <h2 className={`h-gigante${uno.titulo.length > 22 ? " h-largo" : ""}`}>{uno.titulo}</h2>
            {uno.ko && (
              <p className="h-ko" lang="ko">
                {uno.ko}
              </p>
            )}
            <p>Le pusiste {uno.nota}.</p>
          </div>
        </>
      ),
    },
  ];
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

/* --------------------------------------------------------------- compartir */

const MODELOS = [
  { id: "ticket", nombre: "Ticket", alt: "como la cuenta de un restaurante" },
  { id: "fotos", nombre: "Fotitos", alt: "como las fotos de una cabina" },
  { id: "pasaje", nombre: "Pasaje", alt: "como un pasaje a Seúl" },
] as const;

type Lamina = { url: string; archivo: File } | "error" | undefined;

/** Se arman de a una mientras miro las historias, así al final compartir es inmediato. */
function useLaminas(anio: number) {
  const [laminas, setLaminas] = useState<Record<string, Lamina>>({});
  const [intento, setIntento] = useState(0);
  const urls = useRef<string[]>([]);
  const listas = useRef(new Set<string>());

  useEffect(() => {
    const corte = new AbortController();
    (async () => {
      for (const { id } of MODELOS) {
        if (listas.current.has(id)) continue;
        try {
          const res = await fetch(`/api/resumen/${anio}?modelo=${id}&v=${Date.now()}`, { signal: corte.signal });
          if (!res.ok) throw new Error(String(res.status));
          const blob = await res.blob();
          if (corte.signal.aborted) return;
          const url = URL.createObjectURL(blob);
          urls.current.push(url);
          listas.current.add(id);
          setLaminas((x) => ({ ...x, [id]: { url, archivo: new File([blob], `ramyeon-${anio}-${id}.png`, { type: "image/png" }) } }));
        } catch {
          if (corte.signal.aborted) return;
          setLaminas((x) => ({ ...x, [id]: "error" }));
        }
      }
    })();
    return () => corte.abort();
  }, [anio, intento]);

  useEffect(
    () => () => {
      urls.current.forEach((u) => URL.revokeObjectURL(u));
      urls.current = [];
      listas.current.clear();
    },
    [],
  );

  const reintentar = () => {
    setLaminas((x) => Object.fromEntries(Object.entries(x).filter(([, l]) => l !== "error")));
    setIntento((x) => x + 1);
  };
  return { laminas, reintentar };
}

function Compartir({ laminas, reintentar, anio, volver, atras }: ReturnType<typeof useLaminas> & { anio: number; volver: () => void; atras: () => void }) {
  const [elegido, setElegido] = useState<(typeof MODELOS)[number]>(MODELOS[0]);
  const l = laminas[elegido.id];
  const lista = l && l !== "error" ? l : null;
  const puede = lista && navigator.canShare?.({ files: [lista.archivo] });
  const compartir = async () => {
    try {
      await navigator.share({ files: [lista!.archivo] });
    } catch {
      /* cancelado */
    }
  };
  return (
    <>
      {lista ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={elegido.id} src={lista.url} alt={`Mi ${anio} en Ramyeon, ${elegido.alt}`} className={`h-lamina de-${elegido.id}`} />
      ) : (
        <button className="h-lamina-espera" onClick={l === "error" ? reintentar : undefined}>
          {l === "error" ? "No se pudo armar la imagen. Tocá para reintentar." : "Armando la imagen…"}
        </button>
      )}
      <button className="h-zona-atras" onClick={atras} aria-label="Anterior" />
      <div className="h-modelos" role="group" aria-label="Diseño para compartir">
        {MODELOS.map((m) => (
          <button key={m.id} aria-pressed={m.id === elegido.id} onClick={() => setElegido(m)}>
            {m.nombre}
          </button>
        ))}
      </div>
      <div className="h-ticket-botones">
        <button className="h-boton h-boton-suave" onClick={volver}>
          Ver de nuevo
        </button>
        {lista && !puede ? (
          <a className="h-boton" href={lista.url} download={lista.archivo.name}>
            Descargar
          </a>
        ) : (
          <button className="h-boton" disabled={!lista} onClick={compartir}>
            <IconoCompartir /> Compartir
          </button>
        )}
      </div>
    </>
  );
}
