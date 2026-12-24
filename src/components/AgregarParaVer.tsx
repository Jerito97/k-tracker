"use client";

import { useState } from "react";
import type { Media } from "@/lib/types";
import { guardar } from "./acciones";
import { IconoCheck, IconoMas } from "./Iconos";

/** "+ Para ver" de la portada: suma el título a la lista sin salir de Explorar. */
export function AgregarParaVer({ media, id, chico = false }: { media: Media; id: number; chico?: boolean }) {
  const [estado, setEstado] = useState<"listo" | "guardando" | "hecho" | "error">("listo");
  const agregar = async () => {
    setEstado("guardando");
    try {
      await guardar(media, id, { estado: "para_ver" });
      setEstado("hecho");
    } catch {
      setEstado("error");
    }
  };
  return (
    <button className={chico ? "boton boton-suave boton-chico" : "boton"} onClick={agregar} disabled={estado === "guardando" || estado === "hecho"} aria-live="polite">
      {estado === "hecho" ? <IconoCheck className="boton-svg" /> : <IconoMas className="boton-svg" />}
      {estado === "hecho" ? "En tu lista" : estado === "error" ? "Reintentar" : "Para ver"}
    </button>
  );
}
