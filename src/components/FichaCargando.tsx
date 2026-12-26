"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Luz } from "./Luz";
import { posterTocado } from "./Vuelo";

/** Si vengo de tocar un póster, ya se ve ese mientras llega el resto. */
export function FichaCargando() {
  const pathname = usePathname();
  const [poster, setPoster] = useState(() => (typeof window === "undefined" ? null : posterTocado(window.location.pathname)));
  useEffect(() => setPoster(posterTocado(pathname ?? "")), [pathname]);

  return (
    <div className="ficha" aria-busy="true">
      <Luz src={poster} />
      <div className={`hero${poster ? "" : " hero-cargando"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {poster && <img src={poster} alt="" className="hero-img" />}
        <div className="hero-texto">
          <div className="esqueleto-linea larga" />
          <div className="esqueleto-linea corta" />
        </div>
      </div>
    </div>
  );
}
