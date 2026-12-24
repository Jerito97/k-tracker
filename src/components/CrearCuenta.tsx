"use client";

import { useState } from "react";
import { mandar, olvidarGuardado } from "./sesion";

/** Formulario del link de invitación: cuenta nueva, o contraseña nueva si viene `nombreFijo`. */
export function CrearCuenta({
  codigo,
  nombreFijo,
  abierta,
}: {
  codigo: string;
  nombreFijo: string | null;
  /** Quién tiene la sesión abierta en este teléfono, si hay alguien. */
  abierta: string | null;
}) {
  const [nombre, setNombre] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [listo, setListo] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    setError(null);
    try {
      await mandar("/api/entrar/invitacion", { codigo, nombre, password });
      await olvidarGuardado();
      setListo(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
      setCargando(false);
    }
  };

  if (listo) {
    return (
      <div className="entrar-form entrar-texto">
        <h1 className="seccion-h">¡Listo, {nombreFijo ?? nombre.trim()}!</h1>
        <p>
          Para tenerla como app en el iPhone, abrí esta página en Safari y tocá <strong>Compartir</strong> y después{" "}
          <strong>Agregar a inicio</strong>. La primera vez puede pedirte tu nombre y contraseña.
        </p>
        {/* Navegación completa: que no quede nada de la sesión anterior. */}
        <button className="boton boton-ancho" onClick={() => window.location.replace("/")}>
          Empezar
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="entrar-form">
      <p className="entrar-texto">
        {nombreFijo ? `Hola, ${nombreFijo}. Elegí una contraseña nueva.` : "Elegí un nombre y una contraseña para tener tu propia lista. La gente que está en la app va a ver tu lista, tus notas y tus reseñas, y vos las suyas."}
      </p>
      {abierta && (
        <p className="nota-chica">En este teléfono está abierta la cuenta de {abierta}. Si seguís, se cambia por esta.</p>
      )}
      <input
        className="input"
        placeholder="Nombre"
        aria-label="Nombre"
        autoComplete="username"
        autoCorrect="off"
        maxLength={20}
        value={nombreFijo ?? nombre}
        readOnly={nombreFijo !== null}
        onChange={(e) => setNombre(e.target.value)}
      />
      <input
        type="password"
        className="input"
        placeholder="Contraseña (8 o más caracteres)"
        aria-label="Contraseña, 8 o más caracteres"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button
        className="boton boton-ancho"
        disabled={(!nombreFijo && nombre.trim().length < 2) || password.length < 8 || cargando}
      >
        {cargando ? "Un segundo…" : nombreFijo ? "Guardar contraseña" : "Crear mi cuenta"}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
