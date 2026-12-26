import { tamano } from "@/lib/imagenes";

/** El póster muy desenfocado, detrás de todo: tiñe la pantalla con sus colores. */
export function Luz({ src, clase = "" }: { src: string | null | undefined; clase?: string }) {
  const url = tamano(src, "w92");
  if (!url) return null;
  return (
    <div className={`luz ${clase}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" decoding="async" />
    </div>
  );
}
