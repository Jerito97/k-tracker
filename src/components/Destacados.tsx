import { cuandoSale, deTusActores, estados, paraVos, vuelven } from "@/lib/portada";
import { fechaCorta, hoy } from "@/lib/fechas";
import Link from "next/link";
import { FondoCard, PosterCard } from "./PosterCard";

/* Las tres filas propias de Explorar. Van intercaladas en la grilla y llegan
   aparte, sin demorarla; si no hay nada para mostrar, no ocupan lugar. */

export async function FilaVuelven() {
  const h = hoy();
  // Primero las que tienen fecha (la más cercana primero), después las confirmadas sin fecha.
  const lista = [...(await vuelven()).values()].sort((a, b) => (a.fecha ?? "9999").localeCompare(b.fecha ?? "9999"));
  if (lista.length === 0) return null;
  return (
    <section className="destacado">
      <div className="destacado-fila">
        <h2 className="destacado-h">Vuelven</h2>
        {lista.length > 1 && (
          <Link href="/lista?estado=vista&vuelven=1" className="destacado-mas">
            Ver todas
          </Link>
        )}
      </div>
      <div className={`carrusel carrusel-fondo${lista.length === 1 ? " uno" : ""}`}>
        {lista.map((v) => (
          <FondoCard
            key={v.serie.id}
            media="tv"
            id={v.serie.id}
            titulo={v.serie.titulo}
            tituloOriginal={v.serie.tituloOriginal}
            fondo={v.serie.fondo}
            poster={v.serie.poster}
            linea={`T${v.temporada} · ${
              !v.fecha ? "sin fecha todavía" : v.fecha > h ? `vuelve el ${fechaCorta(v.fecha, true)}` : "ya salió"
            }`}
          />
        ))}
      </div>
    </section>
  );
}

export async function FilaActores() {
  const [novedades, mios] = await Promise.all([deTusActores(), estados()]);
  if (novedades.length === 0) return null;
  return (
    <section className="destacado">
      <h2 className="destacado-h">De tus actores</h2>
      <div className={`carrusel carrusel-fondo${novedades.length === 1 ? " uno" : ""}`}>
        {novedades.map((t) => (
          <FondoCard
            key={`${t.media}:${t.id}`}
            media={t.media}
            id={t.id}
            titulo={t.titulo}
            tituloOriginal={t.tituloOriginal}
            fondo={t.fondo}
            poster={t.poster}
            estado={mios.get(`${t.media}:${t.id}`) ?? null}
            linea={`${t.actor} · ${cuandoSale(t.fecha)}`}
          />
        ))}
      </div>
    </section>
  );
}

export async function FilaParaVos() {
  const lista = await paraVos();
  if (lista.length === 0) return null;
  return (
    <section className="destacado">
      <h2 className="destacado-h">Para vos</h2>
      <div className="carrusel carrusel-chico">
        {lista.map((t) => (
          <PosterCard
            key={`${t.media}:${t.id}`}
            media={t.media}
            id={t.id}
            titulo={t.titulo}
            poster={t.poster}
            linea={`Por ${t.por}`}
          />
        ))}
      </div>
    </section>
  );
}
