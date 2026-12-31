"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { tamano } from "@/lib/imagenes";
import { IconoCompartir, IconoX } from "./Iconos";

/* El visor de historias que usan el resumen del año y Tu ADN. */

/** Apretar más que esto es dejar apretado (pausa), no tocar. */
const TOQUE_MS = 280;

export const n = (x: number) => x.toLocaleString("es-AR");
export const lista = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`);

export interface Historia {
  clave: string;
  color: string;
  contenido: React.ReactNode;
}

/** Un diseño de la imagen para compartir. */
export interface Modelo {
  id: string;
  nombre: string;
  alt: string;
}

interface Props {
  titulo: string;
  historias: Historia[];
  modelos: Modelo[];
  /** Dirección de la imagen, lista para agregarle `modelo=`. */
  imagen: string;
  archivo: string;
  volverA: string;
}

/** Pantallas que avanzan solas o al tocar. En la última se comparte. */
export function Visor({ titulo, historias, modelos, imagen, archivo, volverA }: Props) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const desde = useRef(0);
  const laminas = useLaminas(modelos, imagen, archivo);
  const total = historias.length + 1;
  const ultima = i === total - 1;

  const ir = useCallback((d: number) => setI((x) => Math.min(total - 1, Math.max(0, x + d))), [total]);
  const cerrar = useCallback(() => router.push(volverA), [router, volverA]);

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
    <main className={`historias${pausa ? " en-pausa" : ""}`} aria-label={titulo}>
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
          <Compartir {...laminas} modelos={modelos} titulo={titulo} volver={() => setI(0)} atras={() => ir(-1)} />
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

export function Poster({ src, t = "w342" }: { src: string | null; t?: "w342" | "w780" }) {
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={tamano(src, t) ?? ""} alt="" draggable={false} /> : <span className="h-sin-poster" />;
}

export function Contador({ hasta }: { hasta: number }) {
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

/* --------------------------------------------------------------- compartir */

type Lamina = { url: string; archivo: File } | "error" | undefined;

/** Se arman de a una mientras miro las historias, así al final compartir es inmediato. */
function useLaminas(modelos: Modelo[], imagen: string, archivo: string) {
  const [laminas, setLaminas] = useState<Record<string, Lamina>>({});
  const [intento, setIntento] = useState(0);
  const urls = useRef<string[]>([]);
  const listas = useRef(new Set<string>());

  useEffect(() => {
    const corte = new AbortController();
    (async () => {
      for (const { id } of modelos) {
        if (listas.current.has(id)) continue;
        try {
          const res = await fetch(`${imagen}modelo=${id}&v=${Date.now()}`, { signal: corte.signal });
          if (!res.ok) throw new Error(String(res.status));
          const blob = await res.blob();
          if (corte.signal.aborted) return;
          const url = URL.createObjectURL(blob);
          urls.current.push(url);
          listas.current.add(id);
          setLaminas((x) => ({ ...x, [id]: { url, archivo: new File([blob], `${archivo}-${id}.png`, { type: "image/png" }) } }));
        } catch {
          if (corte.signal.aborted) return;
          setLaminas((x) => ({ ...x, [id]: "error" }));
        }
      }
    })();
    return () => corte.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imagen, archivo, intento]);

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

function Compartir({ laminas, reintentar, modelos, titulo, volver, atras }: ReturnType<typeof useLaminas> & { modelos: Modelo[]; titulo: string; volver: () => void; atras: () => void }) {
  const [elegido, setElegido] = useState(modelos[0]);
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
        <img key={elegido.id} src={lista.url} alt={`${titulo} en Ramyeon, ${elegido.alt}`} className={`h-lamina de-${elegido.id}`} />
      ) : (
        <button className="h-lamina-espera" onClick={l === "error" ? reintentar : undefined}>
          {l === "error" ? "No se pudo armar la imagen. Tocá para reintentar." : "Armando la imagen…"}
        </button>
      )}
      <button className="h-zona-atras" onClick={atras} aria-label="Anterior" />
      {modelos.length > 1 && (
        <div className="h-modelos" role="group" aria-label="Diseño para compartir">
          {modelos.map((m) => (
            <button key={m.id} aria-pressed={m.id === elegido.id} onClick={() => setElegido(m)}>
              {m.nombre}
            </button>
          ))}
        </div>
      )}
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
