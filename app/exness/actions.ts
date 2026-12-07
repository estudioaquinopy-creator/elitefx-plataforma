"use server";
import { createClient } from "@/lib/supabase/server";
import { clienteAdmin } from "@/lib/supabase/admin";
import { perfilActual, hoyPY } from "@/lib/sesion";
import { leerAjustes } from "@/lib/ajustes";
import { consultarAfiliacion, consultarCliente } from "@/lib/exnessApi";
import { sumarMeses, exnessEstado } from "@/lib/exness";

export type ResultadoExness = { ok: boolean; mensaje: string };

// Promoción de Exness (hasta el 31/12/2026): valida el correo de Exness de la persona; tiene que ser cliente nuestro (afiliado) y haber hecho el primer depósito.
// Si cumple, recibe `exness_vip_meses` (3) de VIP (el gratuito alumno cuenta desde hoy; el VIP vigente los suma a su vencimiento). Las comisiones por lote y el acceso prioritario a Elite Forge se gestionan a mano.
export async function verificarExness(_prev: ResultadoExness | null, f: FormData): Promise<ResultadoExness> {
  const yo = await perfilActual();
  if (yo.rol === "admin") return { ok: false, mensaje: "El administrador no necesita validar su cuenta." };
  const aj = await leerAjustes();
  if (!exnessEstado(yo, aj).puede) return { ok: false, mensaje: "Esta promoción no está disponible para tu cuenta o ya terminó." };
  const email = String(f.get("correo") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return { ok: false, mensaje: "Escribe un correo válido: el que usaste para crear tu cuenta de Exness." };
  const adm = clienteAdmin();
  if (!adm) return { ok: false, mensaje: "El servicio no está disponible en este momento. Escríbenos por WhatsApp." };

  // Límite anti-abuso: 8 intentos por hora y persona (la API de Exness también tiene límites por minuto).
  const desde = new Date(Date.now() - 3600000).toISOString();
  const { count } = await adm.from("exness_intentos").select("id", { count: "exact", head: true }).eq("user_id", yo.id).gte("created_at", desde);
  if ((count ?? 0) >= 8) return { ok: false, mensaje: "Hiciste demasiados intentos. Espera una hora e inténtalo de nuevo, o escríbenos por WhatsApp." };
  await adm.from("exness_intentos").insert({ user_id: yo.id });

  let afil: Awaited<ReturnType<typeof consultarAfiliacion>>;
  let cli: Awaited<ReturnType<typeof consultarCliente>> = null;
  try {
    afil = await consultarAfiliacion(email);
    if (afil.afiliado && afil.clientUid) cli = await consultarCliente(afil.clientUid);
  } catch (e) {
    console.error("exness verificación", e instanceof Error ? e.message : e);
    return { ok: false, mensaje: "No pudimos consultar Exness ahora. Inténtalo en unos minutos; si sigue igual, escríbenos por WhatsApp." };
  }
  if (!afil.afiliado || !afil.clientUid) return { ok: false, mensaje: "Ese correo no aparece como cliente de ELITE FX en Exness. Revisa que sea el correo exacto de tu cuenta de Exness y que la hayas abierto con nuestro enlace." };
  if (!cli) return { ok: false, mensaje: "Encontramos tu cuenta, pero todavía no aparece en nuestros reportes. Puede tardar unas horas: inténtalo más tarde." };
  const bucketMin = Number(aj.exness_ftd_bucket_min ?? "0") || 0;
  // Se mide con los depósitos TOTALES de la persona (deposit_amount); ftd_amount solo cubre las 24 h siguientes al primer depósito y dejaba afuera a quien empezó con poco y luego depositó más.
  const depositado = Math.max(cli.depositAmount ?? 0, cli.ftdAmount ?? 0);
  if (!cli.ftdRecibido || (bucketMin > 0 && depositado < bucketMin)) {
    return { ok: false, mensaje: "Encontramos tu cuenta, pero todavía no figura el depósito mínimo de US$ 100. Cuando lo hagas vuelve a intentarlo (puede tardar unas horas en reflejarse)." };
  }

  // Una cuenta de Exness solo sirve para UNA cuenta de la plataforma (quien ya validó antes puede volver a validar la suya al vencer su VIP).
  const primera = !yo.exness_verificado_at;
  const { error: eV } = await adm.from("exness_verificaciones").upsert({ user_id: yo.id, email, client_uid: afil.clientUid, cuentas: afil.cuentas.join(","), ftd_amount: cli.ftdAmount }, { onConflict: "user_id" });
  if (eV) {
    if (eV.code === "23505") return { ok: false, mensaje: "Esa cuenta de Exness ya fue validada en otra cuenta de la plataforma. Si es un error, escríbenos por WhatsApp." };
    return { ok: false, mensaje: "No se pudo guardar la validación (¿corriste la migración 0091?)." };
  }
  const mesesVip = Number(aj.exness_vip_meses ?? "3") || 3;
  const mesesPlat = Number(aj.exness_plataforma_meses ?? "12") || 12;
  const hoy = hoyPY();
  const eraAlumno = !!yo.es_alumno;
  // VIP vigente: los meses se suman a su vencimiento actual; gratuito alumno: cuentan desde hoy.
  const base = yo.plan !== "gratis" && yo.vence && yo.vence > hoy ? yo.vence : hoy;
  const { error } = await adm.from("perfiles").update({
    plan: "live_trading",
    vence: sumarMeses(base, mesesVip),
    exness_email: email,
    exness_verificado_at: new Date().toISOString(),
    // El año de cursos y la marca de "ya era alumno" se fijan solo la PRIMERA vez; las renovaciones solo extienden el VIP.
    ...(primera ? { exness_era_alumno: eraAlumno, plataforma_hasta: eraAlumno ? null : sumarMeses(hoy, mesesPlat) } : {}),
  }).eq("id", yo.id);
  if (error) {
    if (primera) await adm.from("exness_verificaciones").delete().eq("user_id", yo.id); // para que pueda reintentar
    return { ok: false, mensaje: "No se pudo activar tu acceso: " + error.message };
  }
  return { ok: true, mensaje: "¡Listo! Tu cuenta de Exness quedó validada y ya tienes acceso VIP." };
}
