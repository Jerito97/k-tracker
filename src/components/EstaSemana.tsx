import Link from "next/link";
import { tamano } from "@/lib/imagenes";
import type { DiaSemana } from "@/lib/semana";
import { fechaCorta, nombreDia } from "@/lib/fechas";
import { IconoCalendarioAviso, IconoCheck } from "./Iconos";

export function EstaSemana({ dias }: { dias: DiaSemana[] }) {
  return (
    <section className="semana" aria-labelledby="semana-h">
      <div className="seccion-fila">
        <h2 className="seccion-h" id="semana-h">
          Esta semana
        </h2>
        <span className="seccion-extra">Capítulos que salen</span>
      </div>
      {dias.length === 0 ? (
        <p className="semana-vacia">
          <IconoCalendarioAviso className="semana-vacia-icono" />
          <span>No hay nuevos capítulos esta semana de lo que estás viendo o tenés pendiente.</span>
        </p>
      ) : (
        <ol className="semana-dias">
          {dias.map((d) => (
            <li key={d.fecha} className="semana-dia">
              <div className="semana-fecha">
                <span className="semana-nombre">{nombreDia(d.fecha)}</span>
                <span className="semana-num">{fechaCorta(d.fecha, true)}</span>
              </div>
              <ul className="semana-estrenos">
                {d.estrenos.map((e) => (
                  <li key={`${e.tvId}-${e.temporada}-${e.episodio}`}>
                    <Link href={`/serie/${e.tvId}`} className={`semana-estreno${e.visto ? " visto" : ""}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {e.poster ? <img src={tamano(e.poster, "w92") ?? ""} alt="" loading="lazy" /> : <span className="semana-sin-poster" />}
                      <span className="semana-texto">
                        <span className="semana-titulo">{e.titulo}</span>
                        <span className="semana-cap">
                          <span lang="ko">{e.episodio}화</span>
                          {e.temporada > 1 ? ` · T${e.temporada}` : ""}
                          {e.nombre && !/^Episode \d+$/.test(e.nombre) ? ` · ${e.nombre}` : ""}
                        </span>
                      </span>
                      {e.visto && <IconoCheck className="semana-visto" />}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
