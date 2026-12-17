import { notFound } from "next/navigation";
import { getDetalle, getTodosLosEpisodios, TmdbError } from "@/lib/tmdb";
import { completarReparto, dondeLosVi, getEntrada, getEpisodiosVistos, getEstados } from "@/lib/biblioteca";
import { anio, decimal, diaArgentina, fechaCorta, hoy } from "@/lib/fechas";
import { IconoEstrella } from "./Iconos";
import { PosterCard, tieneHangul } from "./PosterCard";
import Link from "next/link";
import type { Detalle, Episodio, Media, Proveedor } from "@/lib/types";
import { EstadoBotones } from "./EstadoBotones";
import { FechaVista } from "./FechaVista";
import { MiNota } from "./MiNota";
import { Capitulos } from "./Capitulos";
import { Compartir, Volver } from "./Volver";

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
  const [entrada, episodios, vistos, estados, losVi] = await Promise.all([
    getEntrada(media, id),
    tv ? getTodosLosEpisodios(d) : Promise.resolve([] as Episodio[]),
    tv ? getEpisodiosVistos(id) : Promise.resolve([] as string[]),
    getEstados(),
    dondeLosVi(
      d.reparto.map((p) => p.id),
      { media, id }
    ).catch(() => new Map<number, { titulo: string }[]>()),
  ]);
  // Si hay títulos viejos sin reparto guardado, se completan de a poco (sin esperar).
  void completarReparto().catch(() => {});

  const h = hoy();
  const vistosSet = new Set(vistos);
  const emitidosSinVer = episodios
    .filter((e) => e.fecha && e.fecha <= h && !vistosSet.has(`${e.temporada}-${e.episodio}`))
    .map((e) => ({ temporada: e.temporada, episodio: e.episodio }));

  const original = d.tituloOriginal && d.tituloOriginal !== d.titulo ? d.tituloOriginal : "";
  const hayDondeVer = d.dondeVer.suscripcion.length + d.dondeVer.alquiler.length + d.dondeVer.compra.length > 0;
  const plataforma = d.dondeVer.suscripcion[0] ?? null;

  const datos = [
    tv ? (d.totalEpisodios ? `${d.totalEpisodios} episodios` : null) : "Película",
    !tv && d.duracion ? `${Math.floor(d.duracion / 60)} h ${d.duracion % 60} min` : null,
    d.estadoProduccion,
    anio(d.estreno),
  ].filter(Boolean);

  return (
    <article className="ficha">
      <div className="hero">
        {d.fondo || d.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={d.poster ?? d.fondo ?? ""} alt="" className="hero-img" />
        ) : (
          <div className="hero-img hero-vacio" />
        )}
        <div className="hero-scrim" />
        <div className="hero-botones">
          <Volver />
          <Compartir titulo={d.titulo} />
        </div>
        <div className="hero-texto">
          <h1 className="hero-titulo">{d.titulo}</h1>
          {original && (
            <div className="hero-original" lang={tieneHangul(original) ? "ko" : undefined}>
              {original}
              <svg className="pincelada" viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true">
                <path d="M2 7c20-4 50-6 78-5 14 .5 26 2 38 4" />
              </svg>
            </div>
          )}
        </div>
      </div>

      <div className="ficha-cuerpo">
        <div className="puntajes">
          <div className="puntaje">
            <span className="puntaje-label">TMDB</span>
            <span className="puntaje-num">
              <IconoEstrella className="estrella" />
              {d.puntaje != null ? decimal(d.puntaje) : "—"}
            </span>
          </div>
          <div className={`puntaje${entrada?.nota != null ? "" : " sin-nota"}`}>
            <span className="puntaje-label">Mi nota</span>
            <span className="puntaje-num">
              {entrada?.nota != null ? decimal(entrada.nota) : "—"}
              <small>/10</small>
            </span>
          </div>
          <div className="puntaje">
            <span className="puntaje-label">Plataforma</span>
            {plataforma ? (
              <span className="plataforma-chip">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {plataforma.logo && <img src={plataforma.logo} alt="" />}
                {plataforma.nombre}
              </span>
            ) : (
              <span className="puntaje-sub">No está en AR</span>
            )}
          </div>
        </div>

        {d.sinopsis && (
          <p className="sinopsis" lang={d.sinopsisEnIngles ? "en" : "es"}>
            {d.sinopsis}
            {d.sinopsisEnIngles && <span className="nota-chica"> (sinopsis en inglés)</span>}
          </p>
        )}

        <div className="etiquetas">
          {d.generos.map((g) => (
            <span key={g} className="etiqueta">
              {g}
            </span>
          ))}
          {datos.length > 0 && <span className="etiqueta-datos">{datos.join(" · ")}</span>}
        </div>

        <EstadoBotones
          key={entrada?.estado ?? "nada"}
          media={media}
          id={id}
          estado={entrada?.estado ?? null}
          emitidosSinVer={tv ? emitidosSinVer : []}
        />

        {entrada?.estado === "vista" && entrada.terminadoEn && (
          <FechaVista
            key={entrada.terminadoEn}
            media={media}
            id={id}
            dia={diaArgentina(entrada.terminadoEn)}
            hoy={h}
          />
        )}

        {tv && <Capitulos tvId={id} episodios={episodios} vistos={vistos} hoy={h} />}

        <MiNota
          key={entrada ? "en-lista" : "nuevo"}
          media={media}
          id={id}
          nota={entrada?.nota ?? null}
          resena={entrada?.resena ?? null}
          enLista={!!entrada}
          titulo={d.titulo}
        />

        <section className="ficha-seccion">
          <h2 className="seccion-h">
            Dónde verlo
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
              Reparto
            </h2>
            <ul className="reparto">
              {d.reparto.map((p) => (
                <li key={p.id}>
                  <Link href={`/persona/${p.id}`}>
                    {p.foto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.foto} alt="" loading="lazy" />
                    ) : (
                      <div className="reparto-vacio">{p.nombre.charAt(0)}</div>
                    )}
                    <span className="reparto-nombre">{p.nombre}</span>
                    {p.personaje && <span className="reparto-personaje">{p.personaje}</span>}
                    {losVi.get(p.id)?.length ? (
                      <span className="reparto-visto">
                        También en {losVi.get(p.id)![0].titulo}
                        {losVi.get(p.id)!.length > 1 ? ` y ${losVi.get(p.id)!.length - 1} más` : ""}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {d.similares.length > 0 && (
          <section className="ficha-seccion">
            <h2 className="seccion-h">Si te gustó esto…</h2>
            <div className="carrusel">
              {d.similares.map((t) => (
                <PosterCard
                  key={`${t.media}:${t.id}`}
                  media={t.media}
                  id={t.id}
                  titulo={t.titulo}
                  tituloOriginal={t.tituloOriginal}
                  poster={t.poster}
                  puntaje={t.puntaje}
                  estado={estados.get(`${t.media}:${t.id}`) ?? null}
                  linea={anio(t.fecha)}
                />
              ))}
            </div>
          </section>
        )}

        <section className="ficha-seccion">
          <h2 className="seccion-h">
            Fechas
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
