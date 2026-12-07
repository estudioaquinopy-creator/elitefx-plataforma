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

// ¿Esta persona debe validar su cuenta de Exness antes de usar la plataforma? (migración 0091)
// - Solo gratuitos (nuevos y alumnos); no el administrador ni su modo alumno, ni VIP vigente, ni prueba VIP.
// - Quien ya tenía cuenta antes de la migración ("existente") se bloquea solo hasta `exness_oferta_hasta` (inclusive); quien se registra después, siempre.
// - Interruptor de emergencia: ajuste `exness_obligatorio` = 0. Sin la migración (columna ausente) no se pide nada.
export function exnessPendiente(p: Perfil, aj: Record<string, string>): { pendiente: boolean; existente: boolean } {
  const no = { pendiente: false, existente: false };
  if (p.rol === "admin" || p.vista) return no;
  if (p.exness_verificado_at === undefined || p.exness_verificado_at) return no;
  if (p.plan !== "gratis" || p.prueba_hasta) return no;
  if (aj.exness_obligatorio === "0") return no;
  const desde = aj.exness_desde ? new Date(aj.exness_desde).getTime() : NaN;
  const creado = p.created_at ? new Date(p.created_at).getTime() : NaN;
  const existente = !Number.isNaN(desde) && !Number.isNaN(creado) && creado < desde;
  if (existente && hoyPY() > (aj.exness_oferta_hasta || "2026-12-31")) return { pendiente: false, existente };
  return { pendiente: true, existente };
}
