import { Cuenta } from "@/components/Cuenta";
import { getCuenta, pedirUsuario } from "@/lib/usuario";

export const dynamic = "force-dynamic";

export default async function MiCuenta() {
  await pedirUsuario("/cuenta");
  return <Cuenta {...await getCuenta()} />;
}
