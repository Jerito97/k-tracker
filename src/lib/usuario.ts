import "server-only";
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, iguales, passwordConfigurada, tokenPara } from "./auth";
import { db } from "./db";

const scrypt = promisify(scryptCb) as (clave: string, sal: Buffer, largo: number) => Promise<Buffer>;
const INVITACION_DIAS = 7;
export const CLAVE_MINIMA = 8;

export interface Usuario {
  id: number;
  dueno: boolean;
}

export class NoAutorizado extends Error {
  constructor() {
    super("Sesión vencida. Volvé a entrar.");
  }
}

/** Un problema que le puedo contar tal cual a quien usa la app. */
export class Aviso extends Error {}

/* ------------------------------------------------------------ quién está usando la app */

/** Para no ir a la base en cada consulta: quién es cada cookie, por un minuto. */
const recientes = new Map<string, { u: Usuario; hasta: number }>();

const hash = (codigo: string) => createHash("sha256").update(codigo).digest("hex");

async function dueno(): Promise<Usuario> {
  const sql = await db();
  const [f] = await sql<{ id: number }[]>`select id from usuarios where es_dueno`;
  return { id: f.id, dueno: true };
}

async function buscarUsuario(cookie: string | undefined): Promise<Usuario | null> {
  const password = passwordConfigurada();
  // Sin contraseña configurada: libre en desarrollo, bloqueado en producción (como el middleware).
  if (!password) return process.env.NODE_ENV === "production" ? null : dueno();
  if (!cookie) return null;

  const visto = recientes.get(cookie);
  if (visto && visto.hasta > Date.now()) return visto.u;

  let u: Usuario | null = null;
  if (iguales(cookie, await tokenPara(password))) u = await dueno();
  else {
    const sql = await db();
    const [f] = await sql<{ id: number }[]>`
      select usuario_id as id from sesiones where codigo = ${hash(cookie)}`;
    if (f) u = { id: f.id, dueno: false };
  }
  if (recientes.size > 200) recientes.clear();
  if (u) recientes.set(cookie, { u, hasta: Date.now() + 60_000 });
  else recientes.delete(cookie);
  return u;
}

const deCookie = cache(buscarUsuario);

/** Quien está usando la app; si la sesión no vale, falla (la API responde 401). */
export async function usuarioActual(): Promise<Usuario> {
  const u = await deCookie(cookies().get(COOKIE)?.value);
  if (!u) throw new NoAutorizado();
  return u;
}

/** Lo primero de cada página: sin sesión válida, a la pantalla de entrar. */
export async function pedirUsuario(volver = "/"): Promise<Usuario> {
  const u = await deCookie(cookies().get(COOKIE)?.value);
  if (!u) redirect(volver === "/" ? "/entrar" : `/entrar?volver=${encodeURIComponent(volver)}`);
  return u;
}

export async function pedirDueno(): Promise<Usuario> {
  const u = await usuarioActual();
  if (!u.dueno) throw new Aviso("Solo puede hacerlo quien administra la app.");
  return u;
}

/* ----------------------------------------------------------------- contraseñas */

async function cifrar(clave: string): Promise<string> {
  const sal = randomBytes(16);
  return `${sal.toString("hex")}:${(await scrypt(clave, sal, 32)).toString("hex")}`;
}

async function coincide(clave: string, guardada: string): Promise<boolean> {
  const [sal, esperado] = guardada.split(":").map((x) => Buffer.from(x, "hex"));
  return timingSafeEqual(await scrypt(clave, sal, esperado.length), esperado);
}

function nombreValido(crudo: string): string {
  const nombre = crudo.normalize("NFC").trim().replace(/\s+/g, " ");
  if (!/^[\p{L}\p{N} ._-]{2,20}$/u.test(nombre)) {
    throw new Aviso("El nombre va de 2 a 20 caracteres: letras, números, espacios, punto o guion.");
  }
  return nombre;
}

function claveValida(clave: string): string {
  if (clave.length < CLAVE_MINIMA || clave.length > 200) {
    throw new Aviso(`La contraseña tiene que tener al menos ${CLAVE_MINIMA} caracteres.`);
  }
  return clave;
}

const repetido = (e: unknown) => (e as { code?: string })?.code === "23505";

/* ------------------------------------------------------------- entrar y salir */

async function nuevaSesion(usuarioId: number): Promise<string> {
  const sql = await db();
  const codigo = randomBytes(32).toString("hex");
  await sql`insert into sesiones (codigo, usuario_id) values (${hash(codigo)}, ${usuarioId})`;
  return codigo;
}

/** Devuelve el valor de la cookie, o null si el nombre o la contraseña no van. */
export async function entrar(nombre: string, clave: string): Promise<string | null> {
  const sql = await db();
  const [f] = await sql<{ id: number; clave: string | null; es_dueno: boolean }[]>`
    select id, clave, es_dueno from usuarios where lower(nombre) = lower(${nombre.normalize("NFC").trim()})`;
  if (!f) return null;
  if (f.es_dueno) {
    // El dueño entra con la contraseña de Vercel: si la cambia ahí, se cierran sus sesiones.
    const password = passwordConfigurada();
    if (!password) return null;
    const [esperado, recibido] = await Promise.all([tokenPara(password), tokenPara(clave)]);
    return iguales(esperado, recibido) ? esperado : null;
  }
  return f.clave && (await coincide(clave, f.clave)) ? nuevaSesion(f.id) : null;
}

export async function salir(cookie: string | undefined): Promise<void> {
  if (!cookie) return;
  recientes.delete(cookie);
  const sql = await db();
  await sql`delete from sesiones where codigo = ${hash(cookie)}`;
}

/* ------------------------------------------------------------------ invitaciones */

/** Crea un link de un solo uso: para una cuenta nueva o para cambiar la contraseña de alguien. */
export async function crearInvitacion(usuarioId: number | null): Promise<string> {
  await pedirDueno();
  const sql = await db();
  if (usuarioId !== null) {
    const [f] = await sql`select 1 from usuarios where id = ${usuarioId} and not es_dueno`;
    if (!f) throw new Aviso("Ese usuario no existe.");
    // Solo vale el último link que le hice.
    await sql`delete from invitaciones where usuario_id = ${usuarioId} and usada_en is null`;
  }
  const codigo = randomBytes(24).toString("base64url");
  await sql`insert into invitaciones (codigo, usuario_id, vence_en)
    values (${hash(codigo)}, ${usuarioId}, now() + ${`${INVITACION_DIAS} days`}::interval)`;
  return codigo;
}

/** Si el link sirve, dice para qué: `nombre` viene cuando es para cambiar una contraseña. */
export async function verInvitacion(codigo: string): Promise<{ nombre: string | null } | null> {
  const sql = await db();
  const [f] = await sql<{ nombre: string | null }[]>`
    select u.nombre from invitaciones i left join usuarios u on u.id = i.usuario_id
    where i.codigo = ${hash(codigo)} and i.usada_en is null and i.vence_en > now()`;
  return f ?? null;
}

/** Usa el link (una sola vez) y deja la sesión abierta. */
export async function usarInvitacion(codigo: string, nombreCrudo: string, claveCruda: string): Promise<string> {
  const clave = await cifrar(claveValida(claveCruda));
  const sql = await db();
  const id = await sql
    .begin(async (tx) => {
      const [inv] = await tx<{ usuario_id: number | null }[]>`
        update invitaciones set usada_en = now()
        where codigo = ${hash(codigo)} and usada_en is null and vence_en > now()
        returning usuario_id`;
      if (!inv) throw new Aviso("Este link ya se usó o venció. Pedí uno nuevo.");
      if (inv.usuario_id !== null) {
        await tx`update usuarios set clave = ${clave} where id = ${inv.usuario_id}`;
        await tx`delete from sesiones where usuario_id = ${inv.usuario_id}`;
        return inv.usuario_id;
      }
      // Si el nombre no va o está tomado, se deshace todo y el link sigue sirviendo.
      const [u] = await tx<{ id: number }[]>`
        insert into usuarios (nombre, clave) values (${nombreValido(nombreCrudo)}, ${clave}) returning id`;
      return u.id;
    })
    .catch((e) => {
      throw repetido(e) ? new Aviso("Ese nombre ya está usado. Probá con otro.") : e;
    });
  return nuevaSesion(id);
}

/* ------------------------------------------------------------------------ cuenta */

export async function getCuenta(): Promise<{ nombre: string; dueno: boolean; otros: { id: number; nombre: string }[] }> {
  const u = await usuarioActual();
  const sql = await db();
  const [[yo], otros] = await Promise.all([
    sql<{ nombre: string }[]>`select nombre from usuarios where id = ${u.id}`,
    u.dueno
      ? sql<{ id: number; nombre: string }[]>`select id, nombre from usuarios where not es_dueno order by creado_en`
      : Promise.resolve([]),
  ]);
  return { nombre: yo.nombre, dueno: u.dueno, otros: [...otros] };
}

export async function cambiarNombre(crudo: string): Promise<string> {
  const u = await usuarioActual();
  const nombre = nombreValido(crudo);
  const sql = await db();
  try {
    await sql`update usuarios set nombre = ${nombre} where id = ${u.id}`;
  } catch (e) {
    throw repetido(e) ? new Aviso("Ese nombre ya está usado. Probá con otro.") : e;
  }
  return nombre;
}
