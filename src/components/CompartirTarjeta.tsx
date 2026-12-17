"use client";

import { useEffect, useState } from "react";
import type { Media } from "@/lib/types";
import { IconoCompartir, IconoX } from "./Iconos";

/** Arma la tarjeta (póster + nota + reseña) y la muestra para compartirla o guardarla. */
export function CompartirTarjeta({ media, id, titulo }: { media: Media; id: number; titulo: string }) {
  const [abierta, setAbierta] = useState(false);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!abierta) return;
    let cancelado = false;
    let objeto: string | null = null;
    setArchivo(null);
    setUrl(null);
    setError(null);
    fetch(`/api/tarjeta/${media}/${id}?v=${Date.now()}`)
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "No se pudo armar la tarjeta");
        return r.blob();
      })
      .then((blob) => {
        if (cancelado) return;
        const nombre = `${titulo.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase() || "resena"}.png`;
        objeto = URL.createObjectURL(blob);
        setArchivo(new File([blob], nombre, { type: "image/png" }));
        setUrl(objeto);
      })
      .catch((e) => !cancelado && setError(e instanceof Error ? e.message : "Error"));
    return () => {
      cancelado = true;
      if (objeto) URL.revokeObjectURL(objeto);
    };
  }, [abierta, media, id, titulo]);

  const puedeCompartir =
    archivo && typeof navigator !== "undefined" && navigator.canShare?.({ files: [archivo] });

  const compartir = async () => {
    if (!archivo) return;
    try {
      await navigator.share({ files: [archivo], title: titulo });
    } catch {
      /* cancelado */
    }
  };

  return (
    <>
      <button className="boton boton-secundario compartir-tarjeta" onClick={() => setAbierta(true)}>
        <IconoCompartir className="boton-icono-svg" />
        <span>Compartir como imagen</span>
      </button>

      {abierta && (
        <div className="tarjeta-fondo" role="dialog" aria-modal="true" aria-label="Tarjeta para compartir" onClick={() => setAbierta(false)}>
          <div className="tarjeta-caja" onClick={(e) => e.stopPropagation()}>
            <button className="boton-icono tarjeta-cerrar" aria-label="Cerrar" onClick={() => setAbierta(false)}>
              <IconoX />
            </button>
            {error ? (
              <p className="error">{error}</p>
            ) : url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt={`Tarjeta de ${titulo}`} className="tarjeta-img" />
            ) : (
              <div className="tarjeta-cargando">Armando la tarjeta…</div>
            )}
            {url && (
              <div className="tarjeta-acciones">
                {puedeCompartir ? (
                  <button className="boton boton-ancho" onClick={compartir}>
                    <IconoCompartir className="boton-icono-svg" />
                    <span>Compartir</span>
                  </button>
                ) : (
                  <a className="boton boton-ancho" href={url} download={archivo?.name}>
                    Descargar
                  </a>
                )}
                <p className="nota-chica">También podés mantener apretada la imagen para guardarla.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
