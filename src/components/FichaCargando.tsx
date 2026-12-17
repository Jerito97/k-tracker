export function FichaCargando() {
  return (
    <div className="ficha" aria-busy="true">
      <div className="hero hero-cargando">
        <div className="hero-texto">
          <div className="esqueleto-linea corta" />
          <div className="esqueleto-linea larga" />
          <div className="esqueleto-linea" />
        </div>
      </div>
    </div>
  );
}
