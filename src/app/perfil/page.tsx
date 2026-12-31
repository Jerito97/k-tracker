import Link from "next/link";
import { EntradaAdn } from "@/components/EntradaAdn";
import { Estante } from "@/components/Estante";
import { IconoAjustes } from "@/components/Iconos";
import { InvitarResumen } from "@/components/InvitarResumen";
import { MejoresNotas, PortadaPerfil } from "@/components/PerfilPartes";
import { hrefTitulo } from "@/components/PosterCard";
import { cerrarTerminadas } from "@/lib/biblioteca";
import { decimal, hoy } from "@/lib/fechas";
import { tamano } from "@/lib/imagenes";
import { getEstante, getGustos, getResumen, type ConNota, type Gustos, type TituloPerfil } from "@/lib/perfil";
import { pedirUsuario } from "@/lib/usuario";

export const dynamic = "force-dynamic";

/** Con menos notas que esto, "cómo puntuás" no dice nada. */
const MINIMO_NOTAS = 3;

export default async function Perfil({ searchParams }: { searchParams: { ver?: string } }) {
  await pedirUsuario("/perfil");
  await cerrarTerminadas();
  const verGusto = searchParams.ver === "gusto";
  const [r, contenido] = await Promise.all([getResumen(), verGusto ? MiGusto() : LoQueVi()]);

  return (
    <main className="perfil">
      <PortadaPerfil
        nombre={r.nombre}
        posters={[]}
        linea={
          r.titulos === 0 ? (
            "Todavía no marcaste nada"
          ) : (
            <>
              <b className="perfil-horas">{horas(r.minutos)}</b> entre {r.titulos}{" "}
              {r.titulos === 1 ? "título" : "series y películas"}
            </>
          )
        }
        boton={
          <Link href="/cuenta" className="hero-boton perfil-ajustes" aria-label="Mi cuenta">
            <IconoAjustes />
          </Link>
        }
      />
      <nav className="pestanas perfil-pestanas" aria-label="Secciones del perfil">
        <Pestana href="/perfil" on={!verGusto}>
          Lo que vi
        </Pestana>
        <Pestana href="/perfil?ver=gusto" on={verGusto}>
          Mi ADN
        </Pestana>
      </nav>
      {contenido}
    </main>
  );
}

function Pestana({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={`pestana${on ? " on" : ""}`} aria-current={on ? "page" : undefined} replace scroll={false}>
      {children}
    </Link>
  );
}

async function LoQueVi() {
  const titulos = await getEstante();
  if (titulos.length === 0)
    return <p className="vacio">Cuando termines algo y lo marques como Vista, aparece acá, en el mes en que lo terminaste.</p>;
  return (
    <>
      <InvitarResumen titulos={titulos} />
      <Estante titulos={titulos} hoy={hoy()} />
    </>
  );
}

async function MiGusto() {
  const g = await getGustos();
  const cuantasNotas = g.notas.reduce((a, b) => a + b, 0);
  const { larga, peli } = g.records;
  if (g.generos.length === 0 && cuantasNotas === 0)
    return <p className="vacio">Cuando marques lo que vas viendo y le pongas nota, acá aparecen tus géneros, tus notas y tus actores.</p>;

  return (
    <>
      <EntradaAdn />
      <MejoresNotas titulo="Tus mejores notas" mejores={g.mejores} />

      {g.generos.length > 0 && (
        <section>
          <h2 className="seccion-h">Tu gusto</h2>
          <Frase g={g} />
          <TablaGeneros generos={g.generos} mejor={g.mejorPuntuado} />
        </section>
      )}

      {cuantasNotas >= MINIMO_NOTAS && (
        <section>
          <h2 className="seccion-h">Cómo puntuás</h2>
          {g.promedio && <p className="perfil-frase">{contraTmdb(g.promedio)}</p>}
          <Notas notas={g.notas} />
        </section>
      )}

      {(g.masQueElResto || g.menosQueElResto) && (
        <section>
          <h2 className="seccion-h">No coincidís con el resto</h2>
          <ul className="amigo-lista perfil-lista">
            {g.masQueElResto && <Desacuerdo t={g.masQueElResto} texto="te gustó más" />}
            {g.menosQueElResto && <Desacuerdo t={g.menosQueElResto} texto="te gustó menos" />}
          </ul>
        </section>
      )}

      {g.actores.length > 0 && (
        <section>
          <h2 className="seccion-h">Caras que se repiten</h2>
          <ul className="caras">
            {g.actores.map((a) => (
              <li key={a.id}>
                <Link href={`/persona/${a.id}`}>
                  {a.foto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.foto} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <span className="cara-vacia" aria-hidden="true">
                      {a.nombre.charAt(0)}
                    </span>
                  )}
                  <strong>{a.nombre}</strong>
                  <small>{a.cantidad} títulos</small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(larga || peli) && (
        <section>
          <h2 className="seccion-h">Récords</h2>
          <ul className="amigo-lista perfil-lista">
            {larga && <Record t={larga} etiqueta={`La más larga, ${larga.capitulos} capítulos`} valor={horas(larga.minutos)} />}
            {peli && <Record t={peli} etiqueta="La peli más larga" valor={duracionPeli(peli.minutos)} />}
          </ul>
        </section>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ textos */

function horas(minutos: number) {
  const h = minutos / 60;
  if (minutos > 0 && h < 1) return `${minutos} min`;
  const n = h >= 10 ? Math.round(h).toLocaleString("es-AR") : h.toLocaleString("es-AR", { maximumFractionDigits: 1 });
  return `${n} ${n === "1" ? "hora" : "horas"}`;
}

function duracionPeli(minutos: number) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`;
}

function contraTmdb({ mio, tmdb }: { mio: number; tmdb: number }) {
  const diff = mio - tmdb;
  const cierre = Math.abs(diff) < 0.3 ? "coincidís bastante" : diff < 0 ? "tenés la vara más alta" : "ponés notas más altas";
  return `Tu promedio es ${decimal(mio)}. TMDB les da ${decimal(tmdb)} a esas mismas: ${cierre}.`;
}

function Frase({ g }: { g: Gustos }) {
  if (!g.masVisto) return null;
  const mas = <strong>{g.masVisto.toLowerCase()}</strong>;
  return (
    <p className="perfil-frase">
      {g.soloDrama ? "Además de drama, lo que más ves es " : "Lo que más ves es "}
      {mas}
      {!g.mejorPuntuado ? (
        "."
      ) : g.mejorPuntuado === g.masVisto ? (
        ", y también es lo que mejor puntuás."
      ) : (
        <>
          , pero lo que mejor puntuás es <strong>{g.mejorPuntuado.toLowerCase()}</strong>.
        </>
      )}
    </p>
  );
}

/* ------------------------------------------------------------------- partes */

function TablaGeneros({ generos, mejor }: { generos: Gustos["generos"]; mejor: string | null }) {
  const max = Math.max(...generos.map((x) => x.cantidad));
  const conNota = generos.some((x) => x.nota != null);
  return (
    <table className="gustos">
      <thead className={conNota ? "" : "solo-lectores"}>
        <tr>
          <th>
            <span className="solo-lectores">Género</span>
          </th>
          <th>
            <span className="solo-lectores">Títulos</span>
          </th>
          <th>Tu nota</th>
        </tr>
      </thead>
      <tbody>
        {generos.map((x) => (
          <tr key={x.genero}>
            <td>{x.genero}</td>
            <td>
              <span className="gustos-barra">
                <span style={{ width: `${(x.cantidad / max) * 100}%` }} aria-hidden="true" />
                <span>{x.cantidad}</span>
              </span>
            </td>
            <td className={x.genero === mejor ? "on" : ""}>{x.nota != null ? decimal(x.nota) : ""}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Notas({ notas }: { notas: number[] }) {
  const max = Math.max(...notas);
  const unica = notas.filter((n) => n === max).length === 1;
  return (
    <ol className="notas-barras">
      {notas.map((n, i) => (
        <li key={i} className={unica && n === max ? "on" : ""} aria-label={`${n} con ${i + 1}`}>
          <small aria-hidden="true">{n || ""}</small>
          <span style={{ height: n ? `${(n / max) * 92}px` : undefined }} />
          <em aria-hidden="true">{i + 1}</em>
        </li>
      ))}
    </ol>
  );
}

function Renglon({ t, children }: { t: TituloPerfil; children: React.ReactNode }) {
  return (
    <li>
      <Link href={hrefTitulo(t.media, t.id)} className="amigo-fila">
        {t.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={tamano(t.poster, "w185") ?? ""} alt="" className="fila-poster" loading="lazy" decoding="async" />
        ) : (
          <span className="fila-poster" />
        )}
        {children}
      </Link>
    </li>
  );
}

function Desacuerdo({ t, texto }: { t: ConNota & { tmdb: number }; texto: string }) {
  return (
    <Renglon t={t}>
      <span className="amigo-texto">
        <span>
          {t.titulo} {texto}
        </span>
        <small>TMDB le da {decimal(t.tmdb)}</small>
      </span>
      <span className="amigo-nota" role="img" aria-label={`Vos le pusiste ${t.nota}`}>
        {t.nota}
      </span>
    </Renglon>
  );
}

function Record({ t, etiqueta, valor }: { t: TituloPerfil; etiqueta: string; valor: string }) {
  return (
    <Renglon t={t}>
      <span className="amigo-texto">
        <span>{t.titulo}</span>
        <small>{etiqueta}</small>
      </span>
      <span className="record-valor">{valor}</span>
    </Renglon>
  );
}
