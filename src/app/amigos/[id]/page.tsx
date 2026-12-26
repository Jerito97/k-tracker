import Link from "next/link";
import { notFound } from "next/navigation";
import { PosterCard, hrefTitulo } from "@/components/PosterCard";
import { MejoresNotas, PortadaPerfil } from "@/components/PerfilPartes";
import { Volver } from "@/components/Volver";
import { getPerfil, type TituloDePerfil } from "@/lib/amigos";
import { anio } from "@/lib/fechas";
import { mejoresNotas, mosaico } from "@/lib/perfil";
import { ESTADOS, esEstado, type Estado } from "@/lib/types";
import { pedirUsuario } from "@/lib/usuario";

export const dynamic = "force-dynamic";

const PESTANAS: [Estado, string][] = [
  ["vista", "Vistas"],
  ["viendo", "Viendo"],
  ["para_ver", "Para ver"],
  ["abandonada", "Dejadas"],
];
/** Desde esta nota cuenta como que le encantó. */
const ENCANTO = 8;
const A_LA_VISTA = 5;

const clave = (t: TituloDePerfil) => `${t.media}:${t.id}`;
const distancia = (t: TituloDePerfil) => (t.nota != null && t.mio?.nota != null ? Math.abs(t.nota - t.mio.nota) : -1);

export default async function Perfil({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { estado?: string };
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0 || id > 2_147_483_647) notFound();
  await pedirUsuario(`/amigos/${id}`);
  const perfil = await getPerfil(id);
  if (!perfil) notFound();
  const { nombre, titulos } = perfil;

  const conteo = Object.fromEntries(ESTADOS.map((e) => [e, titulos.filter((t) => t.estado === e).length])) as Record<Estado, number>;
  const viendo = titulos.find((t) => t.estado === "viendo");
  const mejores = mejoresNotas(titulos);
  const recomienda = titulos
    .filter((t) => t.nota != null && t.nota >= ENCANTO && (!t.mio || t.mio.estado === "para_ver"))
    .sort((a, b) => b.nota! - a.nota!)
    .slice(0, 6);
  const comunes = titulos
    .filter((t) => t.estado === "vista" && t.mio?.estado === "vista")
    .sort((a, b) => distancia(b) - distancia(a));
  const conNotas = comunes.filter((t) => distancia(t) >= 0);
  const parecidas = conNotas.filter((t) => distancia(t) <= 1).length;

  const pedida = searchParams.estado;
  const activa: Estado = esEstado(pedida) ? pedida : (PESTANAS.find(([e]) => conteo[e] > 0)?.[0] ?? "vista");
  const mostrados = titulos.filter((t) => t.estado === activa);

  return (
    <div className="perfil">
      <PortadaPerfil
        nombre={nombre}
        posters={mosaico(titulos.filter((t) => t.estado === "vista" || t.estado === "viendo"), mejores)}
        linea={[`${conteo.vista} ${conteo.vista === 1 ? "vista" : "vistas"}`, viendo && `viendo ${viendo.titulo}`]
          .filter(Boolean)
          .join(", ")}
        boton={
          <div className="persona-volver">
            <Volver />
          </div>
        }
      />

      <MejoresNotas titulo="Sus mejores notas" mejores={mejores} />

      {recomienda.length > 0 && (
        <section>
          <h2 className="seccion-h">Le encantaron y no viste</h2>
          <div className="perfil-tres">
            {recomienda.map((t) => (
              <PosterCard
                key={clave(t)}
                media={t.media}
                id={t.id}
                titulo={t.titulo}
                poster={t.poster}
                estado={t.mio?.estado ?? null}
                insignia={`Le puso ${t.nota}`}
              />
            ))}
          </div>
        </section>
      )}

      {comunes.length > 0 && (
        <section>
          <h2 className="seccion-h">Lo que vieron vos y {nombre}</h2>
          <p className="perfil-frase">
            {comunes.length} {comunes.length === 1 ? "título" : "títulos"}.
            {conNotas.length > 1 &&
              (parecidas === 0
                ? " En ninguno pusieron una nota parecida."
                : parecidas === conNotas.length
                  ? " Siempre pusieron casi la misma nota."
                  : ` En ${parecidas} pusieron casi la misma nota.`)}
          </p>
          <Notas titulos={comunes.slice(0, A_LA_VISTA)} nombre={nombre} />
          {comunes.length > A_LA_VISTA && (
            <details className="perfil-mas">
              <summary>Ver las otras {comunes.length - A_LA_VISTA}</summary>
              <Notas titulos={comunes.slice(A_LA_VISTA)} nombre={nombre} />
            </details>
          )}
        </section>
      )}

      <section>
        <h2 className="seccion-h">Su lista</h2>
        <nav className="pestanas" aria-label={`Lista de ${nombre}`}>
          {PESTANAS.map(([e, label]) => (
            <Link
              key={e}
              href={`/amigos/${id}?estado=${e}`}
              className={`pestana${e === activa ? " on" : ""}`}
              aria-current={e === activa ? "page" : undefined}
              replace
              scroll={false}
            >
              {label} <span className="pestana-n">{conteo[e]}</span>
            </Link>
          ))}
        </nav>
        {mostrados.length === 0 ? (
          <p className="vacio">No tiene nada acá.</p>
        ) : (
          <div className="grilla">
            {mostrados.map((t) => (
              <PosterCard
                key={clave(t)}
                media={t.media}
                id={t.id}
                titulo={t.titulo}
                tituloOriginal={t.tituloOriginal}
                poster={t.poster}
                puntaje={t.puntaje}
                estado={t.mio?.estado ?? null}
                linea={anio(t.fecha)}
                insignia={t.nota != null ? `Le puso ${t.nota}` : null}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Notas({ titulos, nombre }: { titulos: TituloDePerfil[]; nombre: string }) {
  return (
    <table className="perfil-notas">
      <thead>
        <tr>
          <th>
            <span className="solo-lectores">Título</span>
          </th>
          <th>{nombre}</th>
          <th>Vos</th>
        </tr>
      </thead>
      <tbody>
        {titulos.map((t) => (
          <tr key={clave(t)}>
            <td>
              <Link href={hrefTitulo(t.media, t.id)}>{t.titulo}</Link>
            </td>
            <td>{t.nota ?? "—"}</td>
            <td>{t.mio?.nota ?? "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
