import "server-only";
import { db } from "./db";
import { usuarioActual } from "./usuario";

type Tabla = "titulos" | "episodios_vistos" | "actores_seguidos";

/**
 * La puerta a los datos de cada usuario. `mis.titulos()` va en lugar de la tabla
 * en cualquier lectura (`from ${mis.titulos("t")}`) y ya trae solo lo de quien
 * está usando la app; para escribir está `yo`, su id. Lo único
 * que lee datos de otra gente, a propósito, es lib/amigos.ts.
 */
export async function mio() {
  // Primero quién soy: lee la cookie enseguida, mientras el pedido está abierto.
  const quien = usuarioActual();
  const [sql, u] = await Promise.all([db(), quien]);
  const leer = (tabla: Tabla) => (alias: string = tabla) =>
    sql`(select * from ${sql(tabla)} where usuario_id = ${u.id}) as ${sql(alias)}`;
  return {
    sql,
    yo: u.id,
    mis: {
      titulos: leer("titulos"),
      episodios_vistos: leer("episodios_vistos"),
      actores_seguidos: leer("actores_seguidos"),
    },
  };
}
