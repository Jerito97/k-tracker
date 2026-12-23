"use client";

import { useState } from "react";
import { PantallaEntrar } from "@/components/PantallaEntrar";
import { mandar, olvidarGuardado } from "@/components/sesion";

export default function Entrar() {
  const [nombre, setNombre] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    setError(null);
    try {
      await mandar("/api/entrar", { nombre, password });
      await olvidarGuardado();
      const volver = new URLSearchParams(window.location.search).get("volver");
      window.location.href = volver && /^\/(?![/\\])/.test(volver) ? volver : "/";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
      setCargando(false);
    }
  };

  return (
    <PantallaEntrar>
      <form onSubmit={enviar} className="entrar-form">
        <input
          className="input"
          placeholder="Nombre"
          aria-label="Nombre"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          autoFocus
        />
        <input
          type="password"
          className="input"
          placeholder="Contraseña"
          aria-label="Contraseña"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="boton boton-ancho" disabled={!nombre.trim() || !password || cargando}>
          {cargando ? "Entrando…" : "Entrar"}
        </button>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </form>
    </PantallaEntrar>
  );
}
