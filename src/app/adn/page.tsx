import { redirect } from "next/navigation";
import { HistoriasAdn } from "@/components/HistoriasAdn";
import { getAdn } from "@/lib/adn";
import { esMedia } from "@/lib/types";
import { pedirUsuario } from "@/lib/usuario";

export const dynamic = "force-dynamic";

/** Tu ADN. Con `?de=tv` o `?de=movie`, solo el de series o el de películas. */
export default async function PaginaAdn({ searchParams }: { searchParams: { de?: string } }) {
  await pedirUsuario("/adn");
  const de = searchParams.de ?? "";
  const adn = await getAdn(esMedia(de) ? de : null);
  if (!adn) redirect("/perfil?ver=gusto");
  return <HistoriasAdn a={adn} />;
}
