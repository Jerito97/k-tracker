"use client";

import { useRouter } from "next/navigation";
import { IconoCaret } from "./Iconos";

/** "Más" en las pestañas de Mi lista: lo que se usa poco (Abandonadas y Mis actores). */
export function MasPestanas({
  activa,
  opciones,
}: {
  activa: string | null;
  opciones: { valor: string; label: string; n: number; href: string }[];
}) {
  const router = useRouter();
  const elegida = opciones.find((o) => o.valor === activa);
  return (
    <label className={`pestana pestana-mas${elegida ? " on" : ""}`}>
      {elegida ? (
        <span>
          {elegida.label} <span className="pestana-n">{elegida.n}</span>
        </span>
      ) : (
        <span>Más</span>
      )}
      <IconoCaret className="pill-caret" />
      <select
        aria-label="Más pestañas"
        value={elegida?.valor ?? ""}
        onChange={(e) => {
          const o = opciones.find((x) => x.valor === e.target.value);
          if (o) router.replace(o.href);
        }}
      >
        <option value="" disabled>
          Más
        </option>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.label} ({o.n})
          </option>
        ))}
      </select>
    </label>
  );
}
