import Link from "next/link";
import { ADN_MIN, ADN_PARTE_MIN, getEntradaAdn } from "@/lib/adn";
import { tamano } from "@/lib/imagenes";

const faltan = (n: number, una: string, varias: string) => (n === 1 ? `Te falta 1 ${una}` : `Te faltan ${n} ${varias}`);

/** En Perfil: Tu ADN completo y, abajo, el de series y el de películas. Lo que no se abre todavía dice cuánto falta. */
export async function EntradaAdn() {
  const { series, pelis, posters } = await getEntradaAdn();
  const total = series + pelis;
  if (total === 0) return null;
  const partes = [
    { de: "tv", nombre: "Series", n: series, una: "serie", varias: "series" },
    { de: "movie", nombre: "Películas", n: pelis, una: "película", varias: "películas" },
  ];
  return (
    <section className="adn-entrada" aria-label="Tu ADN">
      {total >= ADN_MIN ? (
        <Link href="/adn" className="adn-tarjeta">
          <span className="adn-ola" aria-hidden="true">
            {posters.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={tamano(p, "w185") ?? ""} alt="" decoding="async" style={{ transform: `translateY(${Math.round(Math.sin(i * 1.05) * 15)}px)` }} />
            ))}
          </span>
          <strong>Tu ADN</strong>
          <em>Lo que dicen de vos {total} historias</em>
        </Link>
      ) : (
        <div className="adn-tarjeta falta">
          <strong>Tu ADN</strong>
          <em>{faltan(ADN_MIN - total, "vista", "vistas")} para descubrirlo</em>
          <span className="adn-barra" aria-hidden="true">
            <i style={{ width: `${(total / ADN_MIN) * 100}%` }} />
          </span>
        </div>
      )}
      <div className="adn-partes">
        {partes.map((p) =>
          p.n >= ADN_PARTE_MIN ? (
            <Link key={p.de} href={`/adn?de=${p.de}`}>
              <b>{p.nombre}</b>
              <small>Solo tus {p.n}</small>
            </Link>
          ) : (
            <span key={p.de}>
              <b>{p.nombre}</b>
              <small>{faltan(ADN_PARTE_MIN - p.n, p.una, p.varias)}</small>
            </span>
          ),
        )}
      </div>
    </section>
  );
}
