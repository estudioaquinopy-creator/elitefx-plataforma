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
// - Solo gratuitos (nuevos y alumnos, y quien ya fue VIP y venció); no el administrador ni su modo alumno, ni VIP vigente, ni prueba VIP.
// - TODOS los gratuitos (existentes y nuevos) pasan por la pantalla, siempre que entran. "Existente" (registrado antes de `exness_desde`) solo cambia el texto: habla de la oferta hasta `exness_oferta_hasta`.
// - Interruptor de emergencia: ajuste `exness_obligatorio` = 0. Sin la migración (columna ausente) no se pide nada.
export function exnessPendiente(p: Perfil, aj: Record<string, string>): { pendiente: boolean; existente: boolean } {
  const no = { pendiente: false, existente: false };
  if (p.rol === "admin" || p.vista) return no;
  if (p.exness_verificado_at === undefined) return no; // migración 0091 sin correr
  // Sin excepción por haber validado antes: cuando vence el VIP (también el del premio) vuelve a ser gratuito y la pantalla reaparece.
  if (p.plan !== "gratis" || p.prueba_hasta) return no;
  if (aj.exness_obligatorio === "0") return no;
  const desde = aj.exness_desde ? new Date(aj.exness_desde).getTime() : NaN;
  const creado = p.created_at ? new Date(p.created_at).getTime() : NaN;
  const existente = !Number.isNaN(desde) && !Number.isNaN(creado) && creado < desde;
  return { pendiente: true, existente };
}
