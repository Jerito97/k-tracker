import Link from "next/link";
import { FilaAmigo, FilaNovedad } from "@/components/Amigos";
import { PaginaMarca } from "@/components/PaginaMarca";
import { getAmigos, getNovedades } from "@/lib/amigos";
import { pedirUsuario } from "@/lib/usuario";

export const dynamic = "force-dynamic";

export default async function Amigos() {
  const yo = await pedirUsuario("/amigos");
  const [amigos, novedades] = await Promise.all([getAmigos(), getNovedades()]);

  return (
    <>
      <header className="pagina-header amigos-header">
        <PaginaMarca />
        <h1 className="pagina-titulo">Amigos</h1>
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
              <ul className="amigo-lista amigo-ahora">
                {[...amigos].sort((a, b) => Number(!!b.viendo) - Number(!!a.viendo)).map((a) => (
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
