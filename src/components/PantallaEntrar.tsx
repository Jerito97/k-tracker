import { RamaCerezo } from "./Iconos";

/** Marco de las pantallas sin sesión: la marca arriba y el formulario abajo. */
export function PantallaEntrar({ children }: { children: React.ReactNode }) {
  return (
    <main className="entrar">
      <div className="entrar-marca">
        <RamaCerezo className="entrar-rama" />
        <span className="entrar-nombre">Ramyeon</span>
        <span className="entrar-sub">Tracker de k-dramas y películas</span>
      </div>
      {children}
    </main>
  );
}
