import Link from "next/link";
import type { Amigo, Novedad, Opinion, TituloAmigo } from "@/lib/amigos";
import { cuandoFue, hoy } from "@/lib/fechas";
import { tamano } from "@/lib/imagenes";
import { AgregarParaVer } from "./AgregarParaVer";
import { IconoCaret } from "./Iconos";
import { Luz } from "./Luz";
import { hrefTitulo } from "./PosterCard";

function Poster({ t }: { t: TituloAmigo }) {
  return t.poster ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={tamano(t.poster, "w185") ?? ""} alt="" className="fila-poster" loading="lazy" decoding="async" />
  ) : (
    <span className="fila-poster" />
  );
}

const avance = (vistos: number, total: number | null) =>
  vistos === 0 ? "Todavía no marcó capítulos" : total ? `Vio ${vistos} de ${total}` : `Vio ${vistos}`;

/** Una persona y lo que está mirando. Lleva a su perfil. */
export function FilaAmigo({ a }: { a: Amigo }) {
  const v = a.viendo;
  return (
    <li className={v ? "amigo-viendo" : undefined}>
      {v && <Luz src={v.poster} />}
      <Link href={`/amigos/${a.id}`} className="amigo-fila">
        {v ? <Poster t={v} /> : <span className="fila-poster amigo-inicial" aria-hidden="true">{a.nombre.charAt(0).toUpperCase()}</span>}
        <span className="amigo-texto">
          <strong>{a.nombre}</strong>
          <span>{v ? v.titulo : "No está viendo nada"}</span>
          {v?.media === "tv" && (
            <>
              {v.total ? (
                <span className="barra" aria-hidden="true">
                  <span style={{ width: `${Math.min(100, (v.vistos / v.total) * 100)}%` }} />
                </span>
              ) : null}
              <small>{avance(v.vistos, v.total)}</small>
            </>
          )}
        </span>
        <IconoCaret className="amigo-flecha" />
      </Link>
    </li>
  );
}

const VERBO = { termino: "terminó", empezo: "empezó", dejo: "dejó" };
const DE_GOLPE = {
  termino: (n: number) => `sumó ${n} títulos vistos`,
  empezo: (n: number) => `empezó ${n} títulos`,
  dejo: (n: number) => `dejó ${n} títulos`,
};

function loMio(m: Novedad["mio"]): string | null {
  if (!m) return null;
  if (m.estado === "vista") return m.nota != null ? `Vos le pusiste ${m.nota}` : "Vos también la viste";
  return { viendo: "Vos la estás viendo", para_ver: "La tenés en Para ver", abandonada: "Vos la dejaste" }[m.estado];
}

export function FilaNovedad({ n }: { n: Novedad }) {
  const varios = n.cantidad > 1;
  const cuando = cuandoFue(n.dia);
  return (
    <li>
      <Link href={varios ? `/amigos/${n.quien.id}` : hrefTitulo(n.titulo.media, n.titulo.id)} className="amigo-fila">
        <Poster t={n.titulo} />
        <span className="amigo-texto">
          <span>
            <strong>{n.quien.nombre}</strong>{" "}
            {varios ? DE_GOLPE[n.accion](n.cantidad) : `${VERBO[n.accion]} ${n.titulo.titulo}`}
          </span>
          <small>
            {[cuando.charAt(0).toUpperCase() + cuando.slice(1), !varios && loMio(n.mio)].filter(Boolean).join(" · ")}
          </small>
        </span>
        {!varios && n.nota != null && <NotaAmigo nota={n.nota} />}
      </Link>
      {!varios && n.accion === "termino" && !n.mio && (
        <AgregarParaVer media={n.titulo.media} id={n.titulo.id} chico />
      )}
    </li>
  );
}

function NotaAmigo({ nota }: { nota: number }) {
  return (
    <span className="amigo-nota" role="img" aria-label={`Le puso ${nota}`}>
      {nota}
    </span>
  );
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

function queHizo(o: Opinion): string {
  if (o.estado === "viendo") return "la está viendo";
  if (o.estado === "abandonada") return "la dejó";
  if (o.estado === "para_ver") return "la tiene en Para ver";
  if (!o.dia) return "la vio";
  const [y, m] = o.dia.split("-");
  return `la vio en ${MESES[Number(m) - 1]}${y === hoy().slice(0, 4) ? "" : ` de ${y}`}`;
}

/** En la ficha: quién más la vio, qué le puso y su reseña (cerrada, por los spoilers). */
export function OpinionesAmigos({ opiniones, tv }: { opiniones: Opinion[]; tv: boolean }) {
  if (opiniones.length === 0) return null;
  return (
    <section className="ficha-seccion">
      <h2 className="seccion-h">Tus amigos</h2>
      <ul className="amigo-lista">
        {opiniones.map((o) => (
          <li key={o.id} className="amigo-opinion">
            <div className="amigo-texto">
              <Link href={`/amigos/${o.id}`}>
                <strong>{o.nombre}</strong> {queHizo(o)}
              </Link>
              {tv && o.estado === "viendo" && <small>{avance(o.vistos, o.total)}</small>}
              {o.resena && (
                <details>
                  <summary>
                    Leer su reseña <small>Puede tener spoilers</small>
                  </summary>
                  <p>{o.resena}</p>
                </details>
              )}
            </div>
            {o.nota != null && <NotaAmigo nota={o.nota} />}
          </li>
        ))}
      </ul>
    </section>
  );
}
