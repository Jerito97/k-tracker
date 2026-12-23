import { pedirUsuario } from "@/lib/usuario";
import { notFound } from "next/navigation";
import { getPersona, TmdbError } from "@/lib/tmdb";
import { getEstados } from "@/lib/biblioteca";
import { PosterCard } from "@/components/PosterCard";
import { Volver } from "@/components/Volver";
import { SeguirActor } from "@/components/SeguirActor";
import { sigo } from "@/lib/actores";
import { anio, fechaCorta } from "@/lib/fechas";
import type { PersonaDetalle } from "@/lib/types";

export const dynamic = "force-dynamic";

async function cargar(id: number): Promise<PersonaDetalle> {
  try {
    return await getPersona(id);
  } catch (e) {
    if (e instanceof TmdbError && e.message.includes("404")) notFound();
    throw e;
  }
}

function edad(nacimiento: string) {
  const n = new Date(`${nacimiento}T12:00:00Z`);
  const h = new Date();
  let a = h.getUTCFullYear() - n.getUTCFullYear();
  if (h.getUTCMonth() < n.getUTCMonth() || (h.getUTCMonth() === n.getUTCMonth() && h.getUTCDate() < n.getUTCDate())) a--;
  return a;
}

export default async function Persona({ params }: { params: { id: string } }) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  await pedirUsuario(`/persona/${id}`);
  const [p, estados, siguiendo] = await Promise.all([cargar(id), getEstados(), sigo(id).catch(() => false)]);
  const vistos = p.creditos.filter((c) => estados.get(`${c.media}:${c.id}`) === "vista").length;

  return (
    <article className="persona">
      <header className="persona-header">
        <div className="persona-volver">
          <Volver />
        </div>
        {p.foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.foto} alt="" className="persona-foto" />
        ) : (
          <div className="persona-foto persona-foto-vacia">{p.nombre.charAt(0)}</div>
        )}
        <div className="persona-datos">
          <h1 className="persona-nombre">{p.nombre}</h1>
          {p.nombreKo && (
            <p className="persona-ko" lang="ko">
              {p.nombreKo}
            </p>
          )}
          {p.nacimiento && (
            <p className="persona-meta">
              {fechaCorta(p.nacimiento)} · {edad(p.nacimiento)} años
            </p>
          )}
          {p.lugar && <p className="persona-meta">{p.lugar}</p>}
          <p className="persona-meta">
            {p.creditos.length} {p.creditos.length === 1 ? "título coreano" : "títulos coreanos"}
            {vistos > 0 ? ` · viste ${vistos}` : ""}
          </p>
          <SeguirActor id={id} inicial={siguiendo} />
        </div>
      </header>

      {p.biografia && (
        <details className="persona-bio">
          <summary>
            <span className="persona-bio-texto">{p.biografia}</span>
            <span className="link persona-bio-mas">Leer más</span>
          </summary>
          <p className="persona-bio-completa" lang={p.biografiaEnIngles ? "en" : "es"}>
            {p.biografia}
          </p>
          {p.biografiaEnIngles && <p className="nota-chica">Biografía en inglés.</p>}
        </details>
      )}

      <section className="ficha-seccion persona-obras">
        <h2 className="seccion-h">Sus dramas y películas</h2>
        {p.creditos.length === 0 ? (
          <p className="nota-chica">TMDB no tiene títulos coreanos cargados para esta persona.</p>
        ) : (
          <div className="grilla grilla-plana">
            {p.creditos.map((c, i) => (
              <PosterCard
                key={`${c.media}:${c.id}`}
                media={c.media}
                id={c.id}
                titulo={c.titulo}
                tituloOriginal={c.tituloOriginal}
                poster={c.poster}
                puntaje={c.puntaje}
                estado={estados.get(`${c.media}:${c.id}`) ?? null}
                linea={[anio(c.fecha), c.personaje].filter(Boolean).join(" · ")}
                prioridad={i < 4}
              />
            ))}
          </div>
        )}
      </section>
    </article>
  );
}
