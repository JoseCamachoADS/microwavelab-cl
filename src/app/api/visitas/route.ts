import { NextResponse } from "next/server";
import { excedeLimite, ipDe, origenPropio } from "@/lib/limite";
import { leerVisitas, sumarVisita } from "@/lib/visitas";

export const dynamic = "force-dynamic";

const SIN_CACHE = { "Cache-Control": "no-store" };
const ROBOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget/i;

/** Devuelve el total actual. */
export async function GET() {
  const total = await leerVisitas();
  return NextResponse.json({ total }, { headers: SIN_CACHE });
}

/** Suma una visita (el navegador la pide una vez por sesión). Los robots no cuentan. */
export async function POST(req: Request) {
  const agente = req.headers.get("user-agent") ?? "";
  // Solo suma si viene de una página del sitio, no es un robot conocido y no abusa (10 por IP cada 10 minutos).
  const suma =
    !ROBOTS.test(agente) && agente && origenPropio(req) && !(await excedeLimite(`visitas:${ipDe(req)}`, 10, 600));
  const total = suma ? await sumarVisita() : await leerVisitas();
  return NextResponse.json({ total }, { headers: SIN_CACHE });
}
