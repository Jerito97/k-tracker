"use client";

import { useRouter } from "next/navigation";
import { Desplegable } from "./Desplegable";
import { IconoFlechaAbajo } from "./Iconos";
import { ORDENES, type FiltrosLista as Filtros } from "@/lib/lista";

/** Orden, tipo y género de Mi lista; quedan en la URL. */
export function FiltrosLista({ estado, filtros, generos }: { estado: string; filtros: Filtros; generos: string[] }) {
  const router = useRouter();

  const ir = (cambio: Partial<Filtros>) => {
    const f = { ...filtros, ...cambio };
    const p = new URLSearchParams();
    if (estado !== "viendo") p.set("estado", estado);
    if (f.orden) p.set("orden", f.orden);
    if (f.tipo) p.set("tipo", f.tipo);
    if (f.genero) p.set("genero", f.genero);
    const qs = p.toString();
    router.replace(qs ? `/lista?${qs}` : "/lista", { scroll: false });
  };

  return (
    <div className="filtros-fila filtros-lista">
      <Desplegable
        label="Más recientes"
        todos="Más recientes"
        valor={filtros.orden}
        icono={<IconoFlechaAbajo className="pill-caret pill-orden" />}
        opciones={ORDENES.map((o) => ({ valor: o.valor, label: o.label }))}
        onChange={(v) => ir({ orden: v as Filtros["orden"] })}
      />
      <Desplegable
        label="Tipo"
        todos="Series y películas"
        valor={filtros.tipo}
        opciones={[
          { valor: "tv", label: "Series" },
          { valor: "movie", label: "Películas" },
        ]}
        onChange={(v) => ir({ tipo: v as Filtros["tipo"] })}
      />
      {(generos.length > 1 || filtros.genero) && (
        <Desplegable
          label="Género"
          todos="Todos los géneros"
          valor={filtros.genero}
          opciones={generos.map((g) => ({ valor: g, label: g }))}
          onChange={(v) => ir({ genero: v })}
        />
      )}
    </div>
  );
}
