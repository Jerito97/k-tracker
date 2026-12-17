"use client";

export default function ErrorPagina({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="aviso aviso-pagina">
      <span className="aviso-ko" lang="ko">오류</span>
      <h1>Algo salió mal</h1>
      <p>{error.message || "No se pudo cargar esta pantalla."}</p>
      <button className="boton" onClick={reset}>
        Reintentar
      </button>
    </main>
  );
}
