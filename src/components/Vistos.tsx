"use client";

import { createContext, useContext, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Episodio } from "@/lib/types";
import { marcar } from "./acciones";

const clave = (e: { temporada: number; episodio: number }) => `${e.temporada}-${e.episodio}`;

interface Valor {
  ordenados: Episodio[];
  vistos: Set<string>;
  visto: (e: Episodio) => boolean;
  salio: (e: Episodio) => boolean;
  /** El primer capítulo que no vi (puede no haber salido todavía). */
  siguiente: Episodio | undefined;
  sinVer: Episodio[];
  aplicar: (lista: Episodio[], visto: boolean) => Promise<void>;
  error: string | null;
}

const Contexto = createContext<Valor | null>(null);

/** Capítulos vistos de la ficha: los comparten el botón grande y la grilla de capítulos. */
export function VistosProvider({
  tvId,
  episodios,
  vistos: iniciales,
  hoy,
  children,
}: {
  tvId: number;
  episodios: Episodio[];
  vistos: string[];
  hoy: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [vistos, setVistos] = useState(() => new Set(iniciales));
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // Si cambian desde otro lado (ej: marcarla como Vista marca los que faltan), los tomo del servidor.
  const huella = iniciales.join();
  useEffect(() => {
    setVistos(new Set(huella ? huella.split(",") : []));
  }, [huella]);

  const ordenados = useMemo(
    () => [...episodios].sort((a, b) => a.temporada - b.temporada || a.episodio - b.episodio),
    [episodios]
  );
  const visto = (e: Episodio) => vistos.has(clave(e));
  const salio = (e: Episodio) => !!e.fecha && e.fecha <= hoy;

  const aplicar = async (lista: Episodio[], marcado: boolean) => {
    if (lista.length === 0) return;
    const antes = vistos;
    const despues = new Set(vistos);
    for (const e of lista) (marcado ? despues.add(clave(e)) : despues.delete(clave(e)));
    setVistos(despues);
    setError(null);
    try {
      await marcar(tvId, lista.map(({ temporada, episodio }) => ({ temporada, episodio })), marcado);
      startTransition(() => router.refresh());
    } catch (e) {
      setVistos(antes);
      setError(e instanceof Error ? e.message : "Error");
    }
  };

  return (
    <Contexto.Provider
      value={{
        ordenados,
        vistos,
        visto,
        salio,
        siguiente: ordenados.find((e) => !visto(e)),
        sinVer: ordenados.filter((e) => salio(e) && !visto(e)),
        aplicar,
        error,
      }}
    >
      {children}
    </Contexto.Provider>
  );
}

export function useVistos(): Valor {
  const v = useContext(Contexto);
  if (!v) throw new Error("useVistos va adentro de VistosProvider");
  return v;
}
