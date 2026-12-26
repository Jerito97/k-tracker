import { getOpiniones } from "@/lib/amigos";
import { OpinionesAmigos } from "./Amigos";
import { pedirUsuario } from "@/lib/usuario";
import { notFound } from "next/navigation";
import { getDetalle, getTodosLosEpisodios, TmdbError } from "@/lib/tmdb";
import { completarReparto, dondeLosVi, getEntrada, getEpisodiosVistos, getEstados } from "@/lib/biblioteca";
import { anio, decimal, diaArgentina, fechaCorta, hoy } from "@/lib/fechas";
import { IconoEstrella } from "./Iconos";
import { PosterCard, tieneHangul } from "./PosterCard";
import Link from "next/link";
import type { Detalle, Episodio, Media, Proveedor } from "@/lib/types";
import { Luz } from "./Luz";
import { tamano } from "@/lib/imagenes";
import { Acciones } from "./Acciones";
import { FechaVista } from "./FechaVista";
import { MiNota } from "./MiNota";
import { Capitulos } from "./Capitulos";
import { VistosProvider } from "./Vistos";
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
  await pedirUsuario(`/${media === "tv" ? "serie" : "peli"}/${id}`);

  const d = await cargarDetalle(media, id);
  const tv = media === "tv";
  const [entrada, episodios, vistos, estados, losVi, opiniones] = await Promise.all([
    getEntrada(media, id),
    tv ? getTodosLosEpisodios(d) : Promise.resolve([] as Episodio[]),
    tv ? getEpisodiosVistos(id) : Promise.resolve([] as string[]),
    getEstados(),
    dondeLosVi(
      d.reparto.map((p) => p.id),
      { media, id }
    ).catch(() => new Map<number, { titulo: string }[]>()),
    getOpiniones(media, id).catch(() => []),
  ]);
  // Si hay títulos viejos sin reparto guardado, se completan de a poco (sin esperar).
  void completarReparto().catch(() => {});

  const h = hoy();
  const original = d.tituloOriginal && d.tituloOriginal !== d.titulo ? d.tituloOriginal : "";
  const hayDondeVer = d.dondeVer.suscripcion.length + d.dondeVer.alquiler.length + d.dondeVer.compra.length > 0;
  const plataforma = d.dondeVer.suscripcion[0] ?? null;

  const temporadas = d.temporadas.filter((t) => t.numero > 0).length;
  const datos = [
    anio(d.estreno),
    !tv && "Película",
    tv && temporadas > 1 && `${temporadas} temporadas`,
    tv && temporadas <= 1 && d.totalEpisodios && `${d.totalEpisodios} capítulos`,
    !tv && d.duracion && `${Math.floor(d.duracion / 60)} h ${d.duracion % 60} min`,
    plataforma?.nombre,
  ].filter(Boolean);

  const sinopsis = (d.sinopsis || d.generos.length > 0) && (
    <section className="ficha-sinopsis">
      {d.sinopsis && (
        <p className="sinopsis" lang={d.sinopsisEnIngles ? "en" : "es"}>
          {d.sinopsis}
        </p>
      )}
      <p className="ficha-generos">
        {[d.generos.join(", "), d.sinopsisEnIngles && "Sinopsis en inglés"].filter(Boolean).join(" · ")}
      </p>
    </section>
  );
  const amigos = <OpinionesAmigos opiniones={opiniones} tv={tv} />;
  // Si ya la estoy viendo, primero van los capítulos; si la estoy descubriendo, de qué trata.
  const siguiendola = entrada?.estado === "viendo";

  return (
    <article className="ficha">
      <Luz src={d.poster ?? d.fondo} />
      <div className="hero">
        {d.fondo || d.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={d.poster ?? d.fondo ?? ""}
            alt=""
            className="hero-img"
            // El de la grilla ya está bajado: se ve al instante mientras llega el grande.
            style={{ backgroundImage: `url("${tamano(d.poster ?? d.fondo, "w342")}")` }}
          />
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
            </div>
          )}
        </div>
      </div>

      <div className="ficha-cuerpo">
        <p className="ficha-datos">
          {d.puntaje != null && (
            <strong title="Puntaje en TMDB">
              <IconoEstrella className="estrella" /> {decimal(d.puntaje)}
            </strong>
          )}
          {datos.map((x) => (
            <span key={String(x)}>{x}</span>
          ))}
        </p>

        <VistosProvider tvId={id} episodios={episodios} vistos={vistos} hoy={h}>
          <Acciones
            key={entrada?.estado ?? "nada"}
            media={media}
            id={id}
            estado={entrada?.estado ?? null}
            nota={entrada?.nota ?? null}
            estreno={d.estreno}
            hoy={h}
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

          {!siguiendola && amigos}
          {!siguiendola && sinopsis}
          {tv && <Capitulos />}
          {siguiendola && amigos}
          {siguiendola && sinopsis}
        </VistosProvider>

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
