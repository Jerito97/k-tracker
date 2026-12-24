import { PaginaMarca } from "./PaginaMarca";
import { PortadaCargando } from "./Portada";

const huecos = (n: number, clase: string) => Array.from({ length: n }, (_, i) => <div key={i} className={`esqueleto ${clase}`} />);

/* Pantallas instantáneas mientras el servidor arma cada página, con la misma forma que la de verdad. */

export function ExplorarCargando() {
  return (
    <div aria-busy="true">
      <header className="explorar-header">
        <h1 className="marca-nombre">Ramyeon</h1>
      </header>
      <PortadaCargando />
      <main className="grilla grilla-cargando">{huecos(4, "esqueleto-poster")}</main>
    </div>
  );
}

export function ListaCargando() {
  return (
    <div aria-busy="true">
      <header className="pagina-header">
        <PaginaMarca />
        <h1 className="pagina-titulo">Mi lista</h1>
      </header>
      <div className="esqueleto esqueleto-principal" />
      <div className="filas">{huecos(3, "esqueleto-fila")}</div>
    </div>
  );
}

export function StatsCargando() {
  return (
    <div aria-busy="true">
      <header className="stats-header">
        <h1 className="stats-h">Estadísticas</h1>
      </header>
      <main className="stats">
        <div className="esqueleto esqueleto-numero" />
        <div className="esqueleto esqueleto-grafico" />
      </main>
    </div>
  );
}

export function AmigosCargando() {
  return (
    <div aria-busy="true">
      <header className="stats-header">
        <h1 className="stats-h">Amigos</h1>
      </header>
      <div className="filas amigos-cargando">{huecos(5, "esqueleto-fila")}</div>
    </div>
  );
}

export function PerfilCargando() {
  return (
    <div className="perfil" aria-busy="true">
      <div className="esqueleto esqueleto-numero perfil-cargando" />
      <main className="grilla grilla-cargando">{huecos(4, "esqueleto-poster")}</main>
    </div>
  );
}
