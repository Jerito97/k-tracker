import Link from "next/link";
import { GraficoMeses } from "@/components/GraficoMeses";
import { IconoAjustes } from "@/components/Iconos";
import { MejoresNotas, PortadaPerfil } from "@/components/PerfilPartes";
import { hrefTitulo } from "@/components/PosterCard";
import { SelectorPeriodo } from "@/components/SelectorPeriodo";
import { decimal } from "@/lib/fechas";
import { tamano } from "@/lib/imagenes";
import { getGustos, getTiempo, type ConNota, type Gustos, type TituloPerfil } from "@/lib/perfil";
import { pedirUsuario } from "@/lib/usuario";

export const dynamic = "force-dynamic";

/** Con menos notas que esto, "cómo puntuás" no dice nada. */
const MINIMO_NOTAS = 3;

export default async function Perfil({ searchParams }: { searchParams: { periodo?: string } }) {
  await pedirUsuario("/perfil");
  const pedido = Number(searchParams.periodo);
  const periodo = Number.isInteger(pedido) && pedido > 1900 && pedido < 2200 ? pedido : null;
  const [g, t] = await Promise.all([getGustos(), getTiempo(periodo ?? undefined)]);
  const anios = periodo && !t.anios.includes(periodo) ? [periodo, ...t.anios] : t.anios;
  const cuantasNotas = g.notas.reduce((a, b) => a + b, 0);
  const vacio = t.minutos === 0 && g.generos.length === 0 && cuantasNotas === 0;
  const { rapida, larga, lenta, peli } = t.records;

  return (
    <main className="perfil">
      <PortadaPerfil
        nombre={g.nombre}
        posters={g.posters}
        linea={
          t.titulos === 0
            ? "Todavía no marcaste nada"
            : <>
                <b className="perfil-horas">{horas(t.minutos)}</b> entre {t.titulos}{" "}
                {t.titulos === 1 ? "título" : "series y películas"}
              </>
        }
        boton={
          <Link href="/cuenta" className="hero-boton perfil-ajustes" aria-label="Mi cuenta">
            <IconoAjustes />
          </Link>
        }
      />

      {vacio && (
        <p className="vacio">
          Cuando marques lo que vas viendo y le pongas nota, acá se arma tu perfil: tus mejores notas, tus géneros y tus actores.
        </p>
      )}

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

      {t.anios.length > 0 && (
        <section>
          <div className="perfil-tiempo">
            <h2 className="seccion-h">Mes a mes</h2>
            <SelectorPeriodo anios={anios} actual={periodo} />
          </div>
          {t.porMes.some((m) => m.minutos > 0 || m.terminados.length > 0) ? (
            <GraficoMeses key={periodo ?? "todo"} meses={t.porMes} ultimos12={!periodo} />
          ) : (
            <p className="perfil-frase">{periodo ? `No hay nada marcado en ${periodo}.` : "Nada en los últimos 12 meses."}</p>
          )}
        </section>
      )}

      {(rapida || larga || lenta || peli) && (
        <section>
          <h2 className="seccion-h">Récords{periodo ? ` de ${periodo}` : ""}</h2>
          <ul className="amigo-lista perfil-lista">
            {rapida && <Record t={rapida} etiqueta={`La más rápida, ${rapida.capitulos} capítulos`} valor={lapso(rapida.dias)} />}
            {lenta && <Record t={lenta} etiqueta="La que más te duró" valor={lapso(lenta.dias)} />}
            {larga && <Record t={larga} etiqueta={`La más larga, ${larga.capitulos} capítulos`} valor={horas(larga.minutos)} />}
            {peli && <Record t={peli} etiqueta="La peli más larga" valor={duracionPeli(peli.minutos)} />}
          </ul>
        </section>
      )}
    </main>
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

/** "6 días", "3 semanas", "7 meses". */
function lapso(dias: number) {
  if (dias === 1) return "1 día";
  if (dias < 21) return `${dias} días`;
  if (dias < 60) return `${Math.round(dias / 7)} semanas`;
  const meses = Math.round(dias / 30);
  return meses < 24 ? `${meses} meses` : `${(dias / 365).toLocaleString("es-AR", { maximumFractionDigits: 1 })} años`;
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
