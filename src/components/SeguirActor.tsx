"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { seguirActor } from "./acciones";
import { IconoEstrella, IconoEstrellaLinea } from "./Iconos";

/** Botón para seguir (favoritear) a un actor o actriz. */
export function SeguirActor({ id, inicial }: { id: number; inicial: boolean }) {
  const router = useRouter();
  const [siguiendo, setSiguiendo] = useState(inicial);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cambiar = async () => {
    const nuevo = !siguiendo;
    setSiguiendo(nuevo);
    setGuardando(true);
    setError(null);
    try {
      await seguirActor(id, nuevo);
      router.refresh();
    } catch (e) {
      setSiguiendo(!nuevo);
      setError(e instanceof Error ? e.message : "No se pudo guardar");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <button
        className={`seguir${siguiendo ? " on" : ""}`}
        onClick={cambiar}
        disabled={guardando}
        aria-pressed={siguiendo}
      >
        {siguiendo ? <IconoEstrella /> : <IconoEstrellaLinea />}
        {siguiendo ? "Siguiendo" : "Seguir"}
      </button>
      {error && <p className="nota-chica error">{error}</p>}
    </>
  );
}
