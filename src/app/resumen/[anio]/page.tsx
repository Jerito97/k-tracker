import { notFound, redirect } from "next/navigation";
import { Historias } from "@/components/Historias";
import { getResumenAnual } from "@/lib/resumen";
import { pedirUsuario } from "@/lib/usuario";

export const dynamic = "force-dynamic";

export default async function Resumen({ params }: { params: { anio: string } }) {
  if (!/^(19|20)\d{2}$/.test(params.anio)) notFound();
  await pedirUsuario(`/resumen/${params.anio}`);
  const r = await getResumenAnual(Number(params.anio));
  if (!r) redirect("/perfil");
  return <Historias r={r} />;
}
