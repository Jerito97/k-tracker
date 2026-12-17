import { notFound } from "next/navigation";
import { getDetalle, getTodosLosEpisodios, TmdbError } from "@/lib/tmdb";
import { getEntrada, getEpisodiosVistos } from "@/lib/biblioteca";
import { anio, decimal, fechaCorta, hoy } from "@/lib/fechas";
import type { Detalle, Episodio, Media, Proveedor } from "@/lib/types";
import { EstadoBotones } from "./EstadoBotones";
import { MiNota } from "./MiNota";
import { Capitulos } from "./Capitulos";
import { Volver } from "./Volver";

function tieneHangul(s: string) {
  return /[\uac00-\ud7af]/.test(s);
}

async function cargarDetalle(media: Media, id: number): Promise<Detalle> {
  try {
    return await getDetalle(media, id);
  } catch (e) {
    if (e instanceof TmdbError && e.message.includes("404")) notFound();
    throw e;
  }
}

export async function Ficha({ media, id }: { media: Media; id: number }) {
  if (!Number.isInteger(id) || id <= 0) notFound();

  const d = await cargarDetalle(media, id);
  const tv = media === "tv";
  const [entrada, episodios, vistos] = await Promise.all([
    getEntrada(media, id),
    tv ? getTodosLosEpisodios(d) : Promise.resolve([] as Episodio[]),
    tv ? getEpisodiosVistos(id) : Promise.resolve([] as string[]),
  ]);

  const h = hoy();
  const vistosSet = new Set(vistos);
  const emitidosSinVer = episodios
    .filter((e) => e.fecha && e.fecha <= h && !vistosSet.has(`${e.temporada}-${e.episodio}`))
    .map((e) => ({ temporada: e.temporada, episodio: e.episodio }));

  const kicker = [
    tv ? "Serie" : "Película",
    anio(d.estreno),
    tv
      ? d.totalEpisodios
        ? `${d.totalEpisodios} capítulos`
        : null
      : d.duracion
        ? `${Math.floor(d.duracion / 60)} h ${d.duracion % 60} min`
        : null,
  ].filter(Boolean);

  const original = d.tituloOriginal && d.tituloOriginal !== d.titulo ? d.tituloOriginal : "";
  const verticalKo = original && tieneHangul(original) && original.length <= 14;
  const hayDondeVer = d.dondeVer.suscripcion.length + d.dondeVer.alquiler.length + d.dondeVer.compra.length > 0;

  return (
    <article className="ficha">
      <div className="hero">
        {d.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={d.poster} alt="" className="hero-poster" />
        ) : (
          <div className="hero-poster hero-poster-vacio" />
        )}
        <div className="hero-scrim" />
        <Volver />
        {verticalKo && (
          <div className="hero-ko-vertical" lang="ko" aria-hidden="true">
            {original}
          </div>
        )}
        <div className="hero-texto">
          <div className="kicker">{kicker.join(" · ")}</div>
          <h1 className="hero-titulo">{d.titulo}</h1>
          {original && (
            <div className="hero-original" lang={tieneHangul(original) ? "ko" : undefined}>
              {original}
            </div>
          )}
          {d.generos.length > 0 && <div className="hero-generos">{d.generos.join(" · ")}</div>}
        </div>
      </div>

      <div className="ficha-cuerpo">
        <div className="puntajes">
          <div className="puntaje">
            <span className="puntaje-label">TMDB</span>
            <span className="puntaje-num">{d.puntaje != null ? decimal(d.puntaje) : "—"}</span>
            <span className="puntaje-sub">{d.votos > 0 ? `${d.votos.toLocaleString("es-AR")} votos` : "Sin votos"}</span>
          </div>
          <div className="puntaje-sep" />
          <div className={`puntaje puntaje-mio${entrada?.nota != null ? "" : " sin-nota"}`}>
            <span className="puntaje-label">Mi nota</span>
            <span className="puntaje-num">{entrada?.nota ?? "—"}</span>
            <span className="puntaje-sub">
              {entrada?.nota != null && d.puntaje != null
                ? diferencia(entrada.nota, d.puntaje)
                : "Todavía no la puntuaste"}
            </span>
          </div>
        </div>

        {entrada?.resena && (
          <blockquote className="resena-cita">
            <p>{entrada.resena}</p>
          </blockquote>
        )}

        <EstadoBotones
          key={entrada?.estado ?? "nada"}
          media={media}
          id={id}
          estado={entrada?.estado ?? null}
          emitidosSinVer={tv ? emitidosSinVer : []}
        />

        {d.sinopsis && (
          <section className="ficha-seccion">
            <h2 className="seccion-h">
              Sinopsis <span lang="ko">줄거리</span>
              {d.sinopsisEnIngles && <span className="seccion-h-extra">en inglés</span>}
            </h2>
            <p className="sinopsis" lang={d.sinopsisEnIngles ? "en" : "es"}>
              {d.sinopsis}
            </p>
          </section>
        )}

        {tv && <Capitulos tvId={id} episodios={episodios} vistos={vistos} hoy={h} />}

        <MiNota
          key={entrada ? "en-lista" : "nuevo"}
          media={media}
          id={id}
          nota={entrada?.nota ?? null}
          resena={entrada?.resena ?? null}
          enLista={!!entrada}
        />

        <section className="ficha-seccion">
          <h2 className="seccion-h">
            Dónde verlo <span lang="ko">시청</span>
          </h2>
          {hayDondeVer ? (
            <div className="donde">
              <Proveedores titulo="Suscripción" lista={d.dondeVer.suscripcion} />
              <Proveedores titulo="Alquiler" lista={d.dondeVer.alquiler} />
              <Proveedores titulo="Compra" lista={d.dondeVer.compra} />
            </div>
          ) : (
            <p className="nota-chica">No figura en ninguna plataforma de Argentina.</p>
          )}
          {d.dondeVer.link && (
            <a className="link" href={d.dondeVer.link} target="_blank" rel="noreferrer">
              Ver detalle en TMDB ↗
            </a>
          )}
        </section>

        {d.reparto.length > 0 && (
          <section className="ficha-seccion">
            <h2 className="seccion-h">
              Reparto <span lang="ko">출연</span>
            </h2>
            <ul className="reparto">
              {d.reparto.map((p) => (
                <li key={p.id}>
                  {p.foto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.foto} alt="" loading="lazy" />
                  ) : (
                    <div className="reparto-vacio">{p.nombre.charAt(0)}</div>
                  )}
                  <span className="reparto-nombre">{p.nombre}</span>
                  {p.personaje && <span className="reparto-personaje">{p.personaje}</span>}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="ficha-seccion">
          <h2 className="seccion-h">
            Fechas <span lang="ko">방영</span>
          </h2>
          <dl className="fechas">
            <Dato label={tv ? "Primera emisión" : "Estreno"} valor={fechaCorta(d.estreno)} />
            {tv && d.ultimoEpisodio && (
              <Dato
                label="Último capítulo"
                valor={`T${d.ultimoEpisodio.temporada} Cap. ${d.ultimoEpisodio.episodio} · ${fechaCorta(d.ultimoEpisodio.fecha)}`}
              />
            )}
            {tv && d.proximoEpisodio && (
              <Dato
                label="Próximo capítulo"
                valor={`T${d.proximoEpisodio.temporada} Cap. ${d.proximoEpisodio.episodio} · ${fechaCorta(d.proximoEpisodio.fecha)}`}
                destacado
              />
            )}
            {tv && !d.proximoEpisodio && d.ultimaEmision && <Dato label="Última emisión" valor={fechaCorta(d.ultimaEmision)} />}
            {d.estadoProduccion && <Dato label="Estado" valor={d.estadoProduccion} />}
            {d.cadenas.length > 0 && <Dato label="Canal" valor={d.cadenas.join(", ")} />}
            {tv && d.duracion && <Dato label="Duración" valor={`~${d.duracion} min por capítulo`} />}
          </dl>
        </section>

        <p className="credito-tmdb">Datos e imágenes de TMDB.</p>
      </div>
    </article>
  );
}

function diferencia(mia: number, tmdb: number) {
  const diff = Math.round((mia - tmdb) * 10) / 10;
  if (Math.abs(diff) < 0.5) return "Igual que TMDB";
  return diff > 0 ? `${decimal(diff)} más que TMDB` : `${decimal(Math.abs(diff))} menos que TMDB`;
}

function Dato({ label, valor, destacado }: { label: string; valor: string; destacado?: boolean }) {
  if (!valor) return null;
  return (
    <div className={destacado ? "destacado" : undefined}>
      <dt>{label}</dt>
      <dd>{valor}</dd>
    </div>
  );
}

function Proveedores({ titulo, lista }: { titulo: string; lista: Proveedor[] }) {
  if (lista.length === 0) return null;
  return (
    <div className="donde-grupo">
      <span className="donde-titulo">{titulo}</span>
      <ul>
        {lista.map((p) => (
          <li key={p.id} title={p.nombre}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.logo && <img src={p.logo} alt="" />}
            <span>{p.nombre}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
