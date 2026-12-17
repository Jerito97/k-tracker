import { PaginaMarca } from "@/components/PaginaMarca";
/** Pantalla instantánea mientras el servidor arma la página (Explorar, Mi lista, Estadísticas). */
export function PaginaCargando({ titulo, sub, marca = true }: { titulo: string; sub: string; marca?: boolean }) {
  return (
    <div aria-busy="true">
      <header className="pagina-header">
        {marca && <PaginaMarca />}
        <h1 className="pagina-titulo">{titulo}</h1>
        <p className="pagina-sub">{sub}</p>
      </header>
      <main className="grilla">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="poster-esqueleto" />
        ))}
      </main>
    </div>
  );
}
