"use client";

import Link from "next/link";
import { useState } from "react";
import { IconoVolver } from "./Iconos";
import { mandar, olvidarGuardado } from "./sesion";

interface Props {
  nombre: string;
  dueno: boolean;
  otros: { id: number; nombre: string }[];
}

export function Cuenta({ nombre: inicial, dueno, otros }: Props) {
  const [nombre, setNombre] = useState(inicial);
  const [actual, setActual] = useState(inicial);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const [link, setLink] = useState<{ url: string; para: string | null } | null>(null);
  const [copiado, setCopiado] = useState(false);

  const hacer = async (f: () => Promise<void>) => {
    setOcupado(true);
    setError(null);
    try {
      await f();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setOcupado(false);
    }
  };

  const guardarNombre = (e: React.FormEvent) => {
    e.preventDefault();
    void hacer(async () => {
      const r = await mandar<{ nombre: string }>("/api/cuenta", { nombre }, "PUT");
      setNombre(r.nombre);
      setActual(r.nombre);
      setGuardado(true);
    });
  };

  const crearLink = (otro?: { id: number; nombre: string }) =>
    hacer(async () => {
      setLink(null);
      setCopiado(false);
      const { codigo } = await mandar<{ codigo: string }>("/api/cuenta/invitar", otro ? { usuario: otro.id } : {});
      setLink({ url: `${window.location.origin}/entrar/invitacion/${codigo}`, para: otro?.nombre ?? null });
    });

  const compartir = async () => {
    if (!link) return;
    try {
      if (navigator.share) {
        await navigator.share({
          text: link.para ? "Con este link ponés una contraseña nueva en Ramyeon:" : "Te invito a Ramyeon, para llevar la cuenta de los k-dramas:",
          url: link.url,
        });
      } else {
        await navigator.clipboard.writeText(link.url);
        setCopiado(true);
      }
    } catch {
      /* cancelado: el link sigue a la vista */
    }
  };

  const salir = () =>
    hacer(async () => {
      await mandar("/api/salir");
      await olvidarGuardado();
      window.location.replace("/entrar");
    });

  return (
    <>
      <header className="stats-header cuenta-header">
        <Link href="/stats" className="boton-icono" aria-label="Volver a Estadísticas">
          <IconoVolver />
        </Link>
        <h1 className="stats-h">Mi cuenta</h1>
      </header>
      <main className="cuenta">
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <form onSubmit={guardarNombre}>
          <label htmlFor="nombre">Tu nombre, para entrar</label>
          <div className="cuenta-fila">
            <input
              id="nombre"
              className="input"
              value={nombre}
              maxLength={20}
              autoCorrect="off"
              onChange={(e) => {
                setNombre(e.target.value);
                setGuardado(false);
              }}
            />
            <button className="boton boton-suave" disabled={ocupado || nombre.trim() === actual || nombre.trim().length < 2}>
              {guardado ? "Guardado" : "Guardar"}
            </button>
          </div>
        </form>

        {dueno && (
          <section>
            <h2 className="seccion-h">Invitar</h2>
            <p>Quien abra el link crea su cuenta y arma su propia lista. Entre todos pueden ver sus listas, notas y reseñas.</p>
            {link ? (
              <div className="cuenta-link">
                <p>{link.para ? `Link para que ${link.para} ponga una contraseña nueva:` : "Link de invitación:"}</p>
                <code>{link.url}</code>
                <button className="boton boton-grande" onClick={compartir}>
                  {copiado ? "Copiado" : "Compartir link"}
                </button>
                <p className="nota-chica">Sirve una sola vez y vence en 7 días.</p>
              </div>
            ) : (
              <button className="boton boton-grande" onClick={() => crearLink()} disabled={ocupado}>
                Crear link de invitación
              </button>
            )}
            {link && (
              <button className="cuenta-texto" onClick={() => crearLink()} disabled={ocupado}>
                Crear otro link de invitación
              </button>
            )}
            {otros.length > 0 && (
              <ul className="cuenta-otros">
                {otros.map((o) => (
                  <li key={o.id}>
                    <span>{o.nombre}</span>
                    <button className="cuenta-texto" onClick={() => crearLink(o)} disabled={ocupado}>
                      Olvidó su contraseña
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <button className="cuenta-texto cuenta-salir" onClick={salir} disabled={ocupado}>
          Cerrar sesión
        </button>
      </main>
    </>
  );
}
