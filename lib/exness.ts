// Enlace de afiliado (referido) de Exness: lo usan /aliados y Copy trading.
export const EXNESS_URL = "https://one.toexness.com/boarding/sign-up/824658/a/qxn85442w6?lng=es";

import type { Perfil } from "@/lib/sesion";
import { hoyPY } from "@/lib/sesion";

// Suma meses a una fecha AAAA-MM-DD sin desbordar (31 de enero + 1 mes = 28/29 de febrero).
export function sumarMeses(base: string, n: number): string {
  const [a, m, d] = base.split("-").map(Number);
  const total = a * 12 + (m - 1) + n;
  const ya = Math.floor(total / 12);
  const ym = (total % 12) + 1;
  const ultimo = new Date(Date.UTC(ya, ym, 0)).getUTCDate();
  return ya + "-" + String(ym).padStart(2, "0") + "-" + String(Math.min(d, ultimo)).padStart(2, "0");
}

// Promoción de Exness (migración 0091), SOLO hasta `exness_oferta_hasta` (31/12/2026, inclusive; después desaparece todo: pantalla, aviso y validación).
// - bloquea: el GRATUITO ALUMNO (fue VIP y hoy está vencido) no avanza a nada hasta validar su cuenta de Exness (pantalla /exness).
// - puede: el VIP vigente que aún no validó ve un aviso arriba de Inicio (no bloquea) y puede validar en /exness.
// - Los gratuitos nuevos no cambian; el administrador y su modo alumno quedan fuera. Sin la migración (columna ausente) no se pide nada.
// - Un solo interruptor: ajuste `exness_obligatorio` (0 = apagado todo; se enciende con 1 cuando estén las claves EXN_* y la prueba hecha).
export function exnessEstado(p: Perfil, aj: Record<string, string>): { activa: boolean; bloquea: boolean; puede: boolean } {
  const no = { activa: false, bloquea: false, puede: false };
  if (p.rol === "admin" || p.vista) return no;
  if (p.exness_verificado_at === undefined) return no; // migración 0091 sin correr
  if (aj.exness_obligatorio === "0" || !aj.exness_obligatorio) return no;
  if (hoyPY() > (aj.exness_oferta_hasta || "2026-12-31")) return no;
  if (p.prueba_hasta) return no;
  if (p.plan === "gratis") return p.es_alumno ? { activa: true, bloquea: true, puede: true } : no;
  // VIP vigente (sin validar todavía)
  const vigente = !p.vence || p.vence >= hoyPY();
  return vigente && !p.exness_verificado_at ? { activa: true, bloquea: false, puede: true } : no;
}
