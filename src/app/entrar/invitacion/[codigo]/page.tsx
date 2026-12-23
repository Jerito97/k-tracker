import type { Metadata } from "next";
import Link from "next/link";
import { CrearCuenta } from "@/components/CrearCuenta";
import { PantallaEntrar } from "@/components/PantallaEntrar";
import { getCuenta, verInvitacion } from "@/lib/usuario";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Te invitaron a Ramyeon",
  description: "Un tracker de k-dramas y películas coreanas",
  robots: { index: false },
  referrer: "no-referrer",
};

export default async function Invitacion({ params }: { params: { codigo: string } }) {
  const [inv, abierta] = await Promise.all([verInvitacion(params.codigo), getCuenta().catch(() => null)]);
  return (
    <PantallaEntrar>
      {inv ? (
        <CrearCuenta codigo={params.codigo} nombreFijo={inv.nombre} abierta={abierta?.nombre ?? null} />
      ) : (
        <div className="entrar-form entrar-texto">
          <p>Este link ya se usó o venció. Pedí uno nuevo a quien te lo mandó.</p>
          <Link href="/entrar" className="boton boton-ancho">
            Ya tengo cuenta
          </Link>
        </div>
      )}
    </PantallaEntrar>
  );
}
