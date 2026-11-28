// Acceso del administrador a las páginas internas (/uso, /aviso, /asistente, /botones, /honorarios) y sus rutas de API.
// Se usa la clave USO_API_TOKEN (texto largo y aleatorio, mínimo 16 caracteres; se recomiendan 32 o más:
// `openssl rand -base64 32`) enviada como "Authorization: Bearer ...".
// Protección contra adivinar la clave: tras 5 intentos fallidos desde una misma IP, esa IP queda bloqueada 15 minutos.
// El conteo vive en Upstash Redis; sin Redis, en la memoria de cada instancia (menos firme).
// Cuando exista el panel con usuarios y roles, esto se reemplaza por el rol ADMIN.

import { createHash, timingSafeEqual } from "node:crypto";
import { redisLote } from "./redis";

const huella = (t: string) => createHash("sha256").update(t).digest();

const MAX_FALLOS = 5;
const BLOQUEO_S = 15 * 60;
const enMemoria = new Map<string, { n: number; hasta: number }>();

export type ResultadoAdmin = "ok" | "no_configurado" | "no_autorizado" | "bloqueado";

const ipDe = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "desconocida";

async function fallosDe(ip: string): Promise<number> {
  const r = await redisLote([["GET", `admin:fallos:${ip}`]]);
  if (r) return Number(r[0] ?? 0);
  const m = enMemoria.get(ip);
  return m && m.hasta > Date.now() ? m.n : 0;
}

async function sumarFallo(ip: string): Promise<void> {
  const r = await redisLote([["INCR", `admin:fallos:${ip}`], ["EXPIRE", `admin:fallos:${ip}`, BLOQUEO_S]]);
  if (r) return;
  const m = enMemoria.get(ip);
  const vigente = m && m.hasta > Date.now();
  enMemoria.set(ip, { n: (vigente ? m.n : 0) + 1, hasta: Date.now() + BLOQUEO_S * 1000 });
  if (enMemoria.size > 2000) enMemoria.clear();
}

export async function revisarAdmin(req: Request): Promise<ResultadoAdmin> {
  const clave = process.env.USO_API_TOKEN ?? "";
  if (clave.length < 16) return "no_configurado";
  const ip = ipDe(req);
  if ((await fallosDe(ip)) >= MAX_FALLOS) return "bloqueado";
  const enviada = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (timingSafeEqual(huella(enviada), huella(clave))) return "ok";
  await sumarFallo(ip);
  return "no_autorizado";
}
