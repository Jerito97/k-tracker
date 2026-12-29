import Link from "next/link";
import type { Terminado } from "@/lib/perfil";
import { MINIMO_RESUMEN, cargasDeGolpe } from "@/lib/resumen";
import { tamano } from "@/lib/imagenes";

/** La entrada al resumen del año, arriba del estante. Los años anteriores quedan al lado. */
export function InvitarResumen({ titulos }: { titulos: Terminado[] }) {
  const porAnio = new Map<string, Terminado[]>();
  for (const t of titulos) if (t.dia) porAnio.set(t.dia.slice(0, 4), [...(porAnio.get(t.dia.slice(0, 4)) ?? []), t]);
  const anios = [...porAnio].filter(([, ts]) => ts.length >= MINIMO_RESUMEN);
  if (anios.length === 0) return null;
  const [[anio, suyos], ...antes] = anios;
  const deGolpe = [...cargasDeGolpe(suyos).values()].reduce((a, b) => a + b, 0);
  return (
    <section className="invitar">
      <Link href={`/resumen/${anio}`} className="invitar-tarjeta">
        <span>
          <strong>Tu {anio}</strong>
          <em>Mirá cómo fue</em>
        </span>
        <span className="invitar-posters" aria-hidden="true">
          {suyos
            .filter((t) => t.poster)
            .sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0))
            .slice(0, 3)
            .map((t) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={`${t.media}:${t.id}`} src={tamano(t.poster, "w185") ?? ""} alt="" decoding="async" />
            ))}
        </span>
      </Link>
      {antes.length > 0 && (
        <p className="invitar-antes">
          También{" "}
          {antes.map(([a]) => (
            <Link key={a} href={`/resumen/${a}`}>
              {a}
            </Link>
          ))}
        </p>
      )}
      {deGolpe > 0 && (
        <p className="nota-chica">
          Hay {deGolpe} con la fecha del día en que las cargaste. Si son de otros años, corregilas acá abajo y el resumen sale bien.
        </p>
      )}
    </section>
  );
}
