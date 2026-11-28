// Utilidades de protección para rutas públicas de la API.

import { redisLote } from "./redis";

/** Verdadero si la solicitud viene de una página de este mismo sitio (cabecera Origin = Host).
 *  Ojo: un programa externo puede falsificar la cabecera; sirve para frenar usos casuales, no como única defensa. */
export function origenPropio(req: Request): boolean {
  const origen = req.headers.get("origin");
  const host = req.headers.get("host");
  try {
    return Boolean(origen && host && new URL(origen).host === host);
  } catch {
    return false;
  }
}

export const ipDe = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "desconocida";

const enMemoria = new Map<string, { n: number; hasta: number }>();

/** Cuenta una solicitud de `clave` y dice si ya superó `max` dentro de la ventana. Usa Redis (compartido entre
 *  instancias); sin Redis, la memoria de la instancia. */
export async function excedeLimite(clave: string, max: number, ventanaS: number): Promise<boolean> {
  const r = await redisLote([["INCR", `limite:${clave}`], ["EXPIRE", `limite:${clave}`, ventanaS]]);
  if (r) return Number(r[0] ?? 0) > max;
  const m = enMemoria.get(clave);
  const vigente = m && m.hasta > Date.now();
  const n = (vigente ? m.n : 0) + 1;
  enMemoria.set(clave, { n, hasta: vigente ? m.hasta : Date.now() + ventanaS * 1000 });
  if (enMemoria.size > 2000) enMemoria.clear();
  return n > max;
}
