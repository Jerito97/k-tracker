import { redirect } from "next/navigation";

/** Estadísticas ahora es Perfil; queda por si alguien tiene el link viejo. */
export default function Estadisticas() {
  redirect("/perfil");
}
