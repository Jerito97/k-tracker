"use client";

import type { Adn } from "@/lib/adn";
import type { Parecido } from "@/lib/amigos";
import { decimal } from "@/lib/fechas";
import { helice } from "@/lib/helice";
import { Contador, Poster, Visor, lista, n, type Historia } from "./Visor";

const COMPLETO = [
  { id: "helice", nombre: "Hélice", alt: "como una cadena de ADN hecha de fideos" },
  { id: "paquete", nombre: "Paquete", alt: "como un paquete de ramyeon" },
  { id: "afiche", nombre: "Afiche", alt: "como el afiche de una película" },
];
const PARTE = [COMPLETO[1]];

const NOMBRE = { tv: "Tu ADN de series", movie: "Tu ADN de películas" } as const;
const plural = (x: number, una: string, varias: string) => `${n(x)} ${x === 1 ? una : varias}`;

/** Quién sos según todo lo que cargaste: el completo, o el de un solo tipo. */
export function HistoriasAdn({ a }: { a: Adn }) {
  const titulo = a.media ? NOMBRE[a.media] : "Tu ADN";
  return (
    <Visor
      titulo={titulo}
      historias={armar(a)}
      modelos={a.media ? PARTE : COMPLETO}
      imagen={a.media ? `/api/adn?de=${a.media}&` : "/api/adn?"}
      archivo={a.media === "tv" ? "adn-series" : a.media === "movie" ? "adn-peliculas" : "adn"}
      volverA="/perfil?ver=gusto"
    />
  );
}

function armar(a: Adn): Historia[] {
  const cosas = a.media === "tv" ? "series" : a.media === "movie" ? "películas" : "historias";
  const dias = a.horas / 24;
  const extremo = a.amor && (!a.odio || a.amor.nota - a.amor.tmdb >= a.odio.tmdb - a.odio.nota) ? a.amor : a.odio;
  const otro = extremo === a.amor ? a.odio : a.amor;
  const max = Math.max(1, ...(a.notas?.barras ?? []));
  const maxAnio = Math.max(1, ...(a.estrenos?.barras.map((b) => b.n) ?? []));

  const hs: (Historia | false | null)[] = [
    {
      clave: "adn",
      color: a.media === "tv" ? "h-jade" : a.media === "movie" ? "h-vino" : "h-noche",
      contenido: (
        <>
          <Helice posters={a.posters} />
          <div className="h-abajo">
            <p>Lo que dicen de vos {plural(a.total, "historia", cosas)}</p>
            <h1 className="h-gigante">Tu ADN{a.media && <small>de {cosas}</small>}</h1>
            <p className="h-ko" lang="ko">
              {a.nombre} 유전자
            </p>
          </div>
        </>
      ),
    },
    {
      clave: "total",
      color: "h-mandarina",
      contenido: (
        <div className="h-centro">
          <p>Tu ADN tiene</p>
          <p className="h-numero">
            <Contador hasta={a.total} />
          </p>
          <h2>{cosas}</h2>
          <p>
            {!a.media && `${plural(a.series, "serie", "series")} y ${plural(a.pelis, "película", "películas")}. `}
            {a.media !== "movie" && a.capitulos > 0 && `${n(a.capitulos)} capítulos en total. `}
            {dias >= 2
              ? `Si las vieras de corrido, no te levantás del sillón en ${n(Math.round(dias))} días.`
              : a.horas > 0 && `Son ${plural(a.horas, "hora", "horas")} de sillón.`}
          </p>
        </div>
      ),
    },
    a.genes.length > 1 && {
      clave: "nutricional",
      color: "h-manteca",
      contenido: (
        <div className="h-centro">
          <div className="h-etiqueta">
            <h2>Información nutricional</h2>
            <p>Porción: 1 {a.nombre}</p>
            <ol>
              {a.genes.map((g) => (
                <li key={g.nombre}>
                  <span>{g.nombre}</span>
                  <b>{g.pct}%</b>
                </li>
              ))}
            </ol>
            <p>Puede contener trazas de lágrimas.</p>
          </div>
        </div>
      ),
    },
    a.larga && {
      clave: "larga",
      color: "h-vino",
      contenido: (
        <>
          <div className="h-lleno">
            <Poster src={a.larga.poster} t="w780" />
          </div>
          <div className="h-abajo">
            <p>La que más tiempo te llevó</p>
            <h2 className={`h-gigante${a.larga.titulo.length > 22 ? " h-largo" : ""}`}>{a.larga.titulo}</h2>
            <p>
              {a.larga.capitulos > 0 && `${plural(a.larga.capitulos, "capítulo", "capítulos")}. `}
              {tiempo(a.larga.minutos)} de tu vida, y los volverías a dar.
            </p>
          </div>
        </>
      ),
    },
    a.estrenos && {
      clave: "estrenos",
      color: "h-jade",
      contenido: (
        <div className="h-centro">
          <p>Tu mejor cosecha es la de</p>
          <p className="h-numero h-anio">{a.estrenos.anio}</p>
          <Barras
            datos={a.estrenos.barras.map((b) => ({ k: `’${String(b.anio).slice(2)}`, n: b.n, on: b.anio === a.estrenos!.anio }))}
            max={maxAnio}
          />
          <p>
            {plural(a.estrenos.cantidad, "se estrenó", "se estrenaron")} ese año. La más vieja que viste es <strong>{a.estrenos.vieja.titulo}</strong>, de{" "}
            {a.estrenos.vieja.anio}.
          </p>
        </div>
      ),
    },
    a.caras.length > 0 && {
      clave: "caras",
      color: "h-noche",
      contenido: (
        <div className="h-centro">
          <h2>{a.caras.length > 1 ? "Tu elenco estable" : "Tu protagonista"}</h2>
          <ol className={`h-elenco de-${a.caras.length}`}>
            {a.caras.map((c) => (
              <li key={c.nombre}>
                {c.foto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.foto.replace(/\/t\/p\/w\d+\//, "/t/p/h632/")} alt="" draggable={false} />
                ) : (
                  <span aria-hidden="true">{c.nombre.charAt(0)}</span>
                )}
                <b>{c.nombre}</b>
                <small>en {c.titulos.length}</small>
              </li>
            ))}
          </ol>
          <p>
            A {a.caras[0].nombre} ya te conoce la cara: {lista(a.caras[0].titulos.slice(0, 3))}
            {a.caras[0].titulos.length > 3 ? ", entre otras." : "."}
          </p>
        </div>
      ),
    },
    a.notas && {
      clave: "notas",
      color: "h-rosa",
      contenido: (
        <div className="h-centro">
          <p>Tu promedio</p>
          <p className="h-numero h-anio">{decimal(a.notas.promedio)}</p>
          <Barras datos={a.notas.barras.map((x, i) => ({ k: String(i + 1), n: x, on: x === max }))} max={max} />
          <p>{vara(a.notas.tmdb)}</p>
        </div>
      ),
    },
    extremo && {
      clave: "polemica",
      color: "h-manteca",
      contenido: (
        <div className="h-centro">
          <p>{extremo === a.amor ? "La defendés contra el mundo" : "Lo dijiste y lo sostenés"}</p>
          <div className="h-carta">
            <Poster src={extremo.poster} />
          </div>
          <h2>{extremo.titulo}</h2>
          <div className="h-duelo">
            <span>
              <b>{extremo.nota}</b>vos
            </span>
            <span>
              <b>{decimal(extremo.tmdb)}</b>el resto
            </span>
          </div>
          {otro && (
            <p>
              Y al revés: a <strong>{otro.titulo}</strong> le pusiste {otro.nota} y el resto, {decimal(otro.tmdb)}.
            </p>
          )}
        </div>
      ),
    },
    a.joyas && {
      clave: "joyas",
      color: "h-jade",
      contenido: (
        <div className="h-centro">
          <div className="h-joyas" aria-hidden="true">
            {a.joyas.titulos.map((t) => (
              <Poster key={`${t.media}:${t.id}`} src={t.poster} />
            ))}
          </div>
          <h2>{n(a.joyas.cantidad)} que solo viste vos</h2>
          <p>
            Nadie más de Amigos las tiene. Empezá recomendando <strong>{a.joyas.titulos[0]?.titulo}</strong>.
          </p>
        </div>
      ),
    },
    a.gemelo && { clave: "gemelo", color: "h-mandarina", contenido: <Con p={a.gemelo} gemelo /> },
    a.opuesto && { clave: "opuesto", color: "h-noche", contenido: <Con p={a.opuesto} /> },
    ...a.intocables.map((x) => {
      const una = x.cantidad === 1;
      const nombre = x.media === "tv" ? "series" : "películas";
      return {
        clave: `intocables-${x.media}`,
        color: x.media === "tv" ? "h-jade" : "h-vino",
        contenido: (
          <>
            <div className={`h-abanico de-${x.titulos.length}`}>
              {x.titulos.map((t) => (
                <Poster key={t.id} src={t.poster} />
              ))}
            </div>
            <div className="h-abajo">
              <p>{una ? `Tu ${x.media === "tv" ? "serie" : "película"} número uno` : `Tus ${nombre} intocables`}</p>
              <h2 className={`h-gigante${una && x.titulos[0].titulo.length > 22 ? " h-largo" : ""}`}>
                {una ? x.titulos[0].titulo : `${n(x.cantidad)} con un ${x.nota}`}
              </h2>
              <p>
                {una
                  ? `La única con un ${x.nota}.`
                  : `${lista(x.titulos.slice(0, 3).map((t) => t.titulo))}${x.cantidad > 3 ? ", entre otras" : ""}.`}
              </p>
            </div>
          </>
        ),
      };
    }),
    {
      clave: "tipo",
      color: a.media === "tv" ? "h-noche" : "h-mandarina",
      contenido: (
        <div className="h-centro">
          <p>{a.media ? `Con las ${cosas}, lo tuyo es` : "El análisis dio positivo. Lo tuyo es"}</p>
          <p className="h-sello" lang="ko">
            {a.tipo.ko}
          </p>
          <h2>{a.tipo.nombre}</h2>
          <p>{a.tipo.frase}</p>
        </div>
      ),
    },
  ];
  return hs.filter((h): h is Historia => Boolean(h));
}

const tiempo = (minutos: number) => (minutos < 60 ? `${minutos} minutos` : plural(Math.round(minutos / 60), "hora", "horas"));

function vara(diferencia: number | null) {
  if (diferencia == null) return "";
  const cuanto = decimal(Math.abs(diferencia));
  if (Math.abs(diferencia) < 0.3) return "Ponés casi lo mismo que el resto del mundo.";
  return diferencia < 0 ? `Ponés ${cuanto} menos que el resto del mundo. Con vos hay que ganárselo.` : `Ponés ${cuanto} más que el resto del mundo. Te gusta que te guste.`;
}

function Con({ p, gemelo }: { p: Parecido; gemelo?: boolean }) {
  return (
    <div className="h-centro">
      <p>{gemelo ? "Comparten ADN" : "No parecen de la misma familia"}</p>
      <h2 className="h-dupla">
        Vos <i>y</i> {p.nombre}
      </h2>
      <p>
        <strong>
          <Contador hasta={p.porciento} />% de coincidencia
        </strong>{" "}
        en las {p.comunes} que puntuaron los dos.
      </p>
      {p.titulo && (
        <>
          <div className="h-carta">
            <Poster src={p.titulo.poster} />
          </div>
          <p>
            {gemelo ? "Coinciden en amar" : "Mejor no hablar de"} <strong>{p.titulo.titulo}</strong>.
          </p>
        </>
      )}
    </div>
  );
}

function Barras({ datos, max }: { datos: { k: string; n: number; on: boolean }[]; max: number }) {
  return (
    <ol className="h-barras" aria-hidden="true">
      {datos.map((d, i) => (
        <li key={d.k} className={d.on ? "on" : ""}>
          <small>{d.n || ""}</small>
          <i style={{ height: `${(d.n / max) * 100}%`, animationDelay: `${0.4 + i * 0.06}s` }} />
          <em>{d.k}</em>
        </li>
      ))}
    </ol>
  );
}

/* La hélice sube sin fin: se dibuja dos veces lo mismo y se corre justo una. */
const VUELTA = 440;
const TRAMO = VUELTA * 2;
const H = helice(170, 128, VUELTA, TRAMO * 2);

function Helice({ posters }: { posters: string[] }) {
  if (posters.length === 0) return null;
  const porTramo = H.puntas.length;
  return (
    <div className="h-helice" aria-hidden="true">
      <div>
        <svg width="340" height={TRAMO * 2} viewBox={`0 0 340 ${TRAMO * 2}`}>
          {H.peldanos.map((p) => (
            <line key={p.y} className="peldano" x1={p.x1} x2={p.x2} y1={p.y} y2={p.y} />
          ))}
          {[H.b, H.a, H.adelante].map((d, i) => (
            <g key={i}>
              <path className="borde" d={d} />
              <path className="fideo" d={d} />
              <path className="brillo" d={d} />
            </g>
          ))}
        </svg>
        {H.puntas.map((p, i) => (
          <div key={p.y} style={{ top: p.y }}>
            {/* Los de la segunda mitad repiten los de la primera, para que no se note el salto. */}
            <Poster src={posters[(i % (porTramo / 2)) % posters.length]} />
          </div>
        ))}
      </div>
    </div>
  );
}
