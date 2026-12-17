"use client";

import { useState } from "react";

export default function Entrar() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    setError(null);
    try {
      const res = await fetch("/api/entrar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "No se pudo entrar");
      const volver = new URLSearchParams(window.location.search).get("volver");
      window.location.href = volver && volver.startsWith("/") && !volver.startsWith("//") ? volver : "/";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
      setCargando(false);
    }
  };

  return (
    <main className="entrar">
      <div className="entrar-marca">
        <span className="entrar-ko" lang="ko">일기</span>
        <span className="entrar-es">Ilgi</span>
        <span className="entrar-sub">Mi diario de dramas</span>
      </div>
      <form onSubmit={enviar} className="entrar-form">
        <input
          type="password"
          className="input"
          placeholder="Contraseña"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
        />
        <button className="boton boton-ancho" disabled={!password || cargando}>
          {cargando ? "Entrando…" : "Entrar"}
        </button>
        {error && <p className="error">{error}</p>}
      </form>
    </main>
  );
}
