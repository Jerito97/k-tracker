"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Media } from "@/lib/types";
import { guardar } from "./acciones";
import { CompartirTarjeta } from "./CompartirTarjeta";

interface Props {
  media: Media;
  id: number;
  nota: number | null;
  resena: string | null;
  enLista: boolean;
  titulo: string;
}

export function MiNota({ media, id, nota: notaInicial, resena: resenaInicial, enLista, titulo }: Props) {
  const router = useRouter();

  // Si vengo de "Ponerle nota", bajo hasta acá: la ficha carga después de que el navegador buscó el #.
  useEffect(() => {
    if (window.location.hash === "#mi-nota") document.getElementById("mi-nota")?.scrollIntoView({ block: "center" });
  }, []);
  const [nota, setNota] = useState<number | null>(notaInicial);
  const [resena, setResena] = useState(resenaInicial ?? "");
  const [guardada, setGuardada] = useState(resenaInicial ?? "");
  const [estado, setEstado] = useState<"" | "guardando" | "ok">("");
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const puntuar = async (n: number) => {
    const nueva = n === nota ? null : n;
    const anterior = nota;
    setNota(nueva);
    setError(null);
    try {
      await guardar(media, id, { nota: nueva });
      startTransition(() => router.refresh());
    } catch (e) {
      setNota(anterior);
      setError(e instanceof Error ? e.message : "Error");
    }
  };

  const guardarResena = async () => {
    setEstado("guardando");
    setError(null);
    try {
      await guardar(media, id, { resena: resena.trim() || null });
      setGuardada(resena);
      setEstado("ok");
      startTransition(() => router.refresh());
    } catch (e) {
      setEstado("");
      setError(e instanceof Error ? e.message : "Error");
    }
  };

  const cambiosSinGuardar = resena !== guardada;

  return (
    <section className="ficha-seccion" id="mi-nota">
      <h2 className="seccion-h">Mi nota y reseña</h2>
      <div className="nota-selector" role="radiogroup" aria-label="Mi nota del 1 al 10">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            role="radio"
            aria-checked={nota === n}
            className={`nota-punto${nota != null && n <= nota ? " lleno" : ""}${nota === n ? " on" : ""}`}
            onClick={() => puntuar(n)}
          >
            {n}
          </button>
        ))}
      </div>
      {!enLista && nota == null && <p className="nota-chica">Si le ponés nota, se agrega a tu lista como Vista.</p>}

      <textarea
        className="resena"
        placeholder="¿Qué te pareció? Escribí tu reseña…"
        value={resena}
        onChange={(e) => {
          setResena(e.target.value);
          setEstado("");
        }}
        rows={4}
        maxLength={5000}
      />
      <div className="resena-acciones">
        {error && <span className="error">{error}</span>}
        {estado === "ok" && !cambiosSinGuardar && <span className="ok">Guardada</span>}
        <button className="boton" onClick={guardarResena} disabled={!cambiosSinGuardar || estado === "guardando"}>
          {estado === "guardando" ? "Guardando…" : "Guardar reseña"}
        </button>
      </div>
      {enLista && (nota != null || guardada.trim()) && <CompartirTarjeta media={media} id={id} titulo={titulo} />}
    </section>
  );
}
