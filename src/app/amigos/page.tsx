import Link from "next/link";
import { FilaAmigo, FilaNovedad } from "@/components/Amigos";
import { getAmigos, getNovedades } from "@/lib/amigos";
import { pedirUsuario } from "@/lib/usuario";

export const dynamic = "force-dynamic";

export default async function Amigos() {
  const yo = await pedirUsuario("/amigos");
  const [amigos, novedades] = await Promise.all([getAmigos(), getNovedades()]);

  return (
    <>
      <header className="stats-header">
        <h1 className="stats-h">Amigos</h1>
        {yo.dueno && (
          <Link href="/cuenta" className="amigos-invitar">
            Invitar
          </Link>
        )}
      </header>
      <main className="amigos">
        {amigos.length === 0 ? (
          <p className="vacio">Todavía no hay nadie más. Cuando alguien cree su cuenta, vas a ver acá qué está mirando.</p>
        ) : (
          <>
            <section>
              <h2 className="seccion-h">Ahora mismo</h2>
              <ul className="amigo-lista">
                {amigos.map((a) => (
                  <FilaAmigo key={a.id} a={a} />
                ))}
              </ul>
            </section>
            <section>
              <h2 className="seccion-h">Lo último</h2>
              {novedades.length === 0 ? (
                <p className="nota-chica">Cuando alguien empiece o termine algo, aparece acá.</p>
              ) : (
                <ul className="amigo-lista">
                  {novedades.map((n) => (
                    <FilaNovedad key={`${n.quien.id}:${n.accion}:${n.titulo.media}:${n.titulo.id}`} n={n} />
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
