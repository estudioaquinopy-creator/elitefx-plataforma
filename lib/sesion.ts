import { cache } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type Perfil = {
  id: string;
  nombre: string;
  email: string;
  rol: "admin" | "alumno";
  plan: "gratis" | "live_trading" | "scanner"; // en la práctica: gratuito o VIP (live_trading); "scanner" es un valor antiguo que se trata como VIP
  vence: string | null;
  telefono: string | null;
  avatar_url?: string | null;
  terminos_version?: string | null; // versión de los términos aceptada (undefined = migración 0052 sin correr)
  prueba_hasta?: string | null; // prueba VIP por enlace de invitación (vuelve a gratuito al vencer)
  grupo_wa_at?: string | null; // cuándo tocó "Unirme al grupo" de WhatsApp (migración 0068)
  es_alumno?: boolean; // fue VIP alguna vez: si hoy es gratuito, es "gratuito alumno" (todos los cursos)
  calendario_bono_hasta?: string | null; // calendario gratis ya otorgado (miembros gratuitos)
  created_at?: string;
  exness_verificado_at?: string | null; // cuenta de Exness validada (migración 0091; undefined = sin correr)
  plataforma_hasta?: string | null; // fin del año de acceso a los cursos dado por el premio de Exness
  notif_leidas_at: string | null;
  vista?: "gratis" | "alumno" | "miembro"; // el administrador está viendo la plataforma como alumno
};

export const ZONA = "America/Asuncion";

// Fecha de hoy en Paraguay, formato AAAA-MM-DD.
export function hoyPY(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: ZONA });
}

// Devuelve el perfil del usuario con sesión o lo manda al login.
export const perfilActual = cache(async (): Promise<Perfil> => {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("perfiles").select("*").eq("id", user.id).single();
  if (!data) redirect("/login");
  const real = data as Perfil;
  // Prueba VIP vencida: vuelve a gratuito (se devuelve ya como gratuito y se actualiza la base).
  if (real.prueba_hasta && real.rol !== "admin" && new Date(real.prueba_hasta).getTime() <= Date.now()) {
    try { await supabase.rpc("cerrar_pruebas_vencidas"); } catch { /* se reintenta en la próxima visita */ }
    return { ...real, plan: "gratis", vence: null, prueba_hasta: null };
  }
  // VIP vencido: pasa a gratuito alumno (se devuelve ya así y se actualiza la base).
  if (real.rol !== "admin" && real.plan !== "gratis" && !real.prueba_hasta && real.vence && real.vence < hoyPY()) {
    try { await supabase.rpc("cerrar_pruebas_vencidas"); } catch { /* se reintenta en la próxima visita */ }
    return { ...real, plan: "gratis", es_alumno: true };
  }
  // Premio de Exness: al cumplirse el año de acceso a los cursos (si no era alumno antes) vuelve a gratuito nuevo.
  if (real.rol !== "admin" && real.plan === "gratis" && real.plataforma_hasta && real.plataforma_hasta < hoyPY()) {
    try { await supabase.rpc("exness_cerrar_premios"); } catch { /* se reintenta en la próxima visita */ }
    return { ...real, es_alumno: false, plataforma_hasta: null };
  }
  // Modo alumno: el administrador ve la plataforma tal como la ve un alumno (miembro o gratis).
  const vista = cookies().get("ver_como")?.value;
  if (real.rol === "admin" && (vista === "miembro" || vista === "gratis" || vista === "alumno")) {
    const lim = new Date(); lim.setDate(lim.getDate() + 30);
    const vip = vista === "miembro"; // "gratis" = gratuito nuevo, "alumno" = gratuito alumno, "miembro" = VIP
    return { ...real, rol: "alumno", plan: vip ? "live_trading" : "gratis", vence: vip ? lim.toISOString().slice(0, 10) : null, es_alumno: vista === "alumno", vista };
  }
  return real;
});

// VIP vigente: administrador o plan VIP cuya fecha de vencimiento no pasó (sin fecha = no vencido). Al vencer pasa a gratuito alumno (solo cursos y tutoriales).
export function vipVigente(p: Perfil): boolean {
  return p.rol === "admin" || (p.plan !== "gratis" && (!p.vence || p.vence >= hoyPY()));
}

// Plan que cuenta para el ranking: quien está en prueba o tiene el VIP vencido se trata como gratuito.
export function planRanking(p: Perfil): "gratis" | "live_trading" | "scanner" {
  return p.prueba_hasta || !vipVigente(p) ? "gratis" : p.plan;
}

export function esMiembro(p: Perfil): boolean {
  return p.rol === "admin" || p.plan !== "gratis" || !!p.es_alumno;
}

// Primer nombre para saludar; si no hay nombre, la parte del correo antes de la @.
export function primerNombre(p: Perfil): string {
  const base = (p.nombre || "").trim() || p.email.split("@")[0].replace(/[._-]+/g, " ");
  const n = base.split(/\s+/)[0] || "";
  return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
}

export type Permisos = {
  admin: boolean;
  miembro: boolean;
  cursos: boolean;
  calendario: boolean;
  tutoriales: boolean;
  comunidad: boolean;
  journal: boolean;
  noticias: boolean;
  soloMiercolesNY: boolean; // gratuito nuevo: del calendario solo la sesión de Nueva York de los miércoles
};

// Qué puede hacer esta persona: plan + vencimiento + accesos puntuales que concedió el administrador.
export const permisos = cache(async (p: Perfil): Promise<Permisos> => {
  const { data } = await createClient().from("accesos").select("seccion, concedido").eq("user_id", p.id);
  const ov = new Set(((data ?? []) as { seccion: string; concedido: boolean }[]).filter((a) => a.concedido).map((a) => a.seccion));
  const admin = p.rol === "admin";
  const miembro = admin || p.plan !== "gratis" || !!p.es_alumno; // VIP o gratuito alumno: todos los cursos y tutoriales
  const vip = vipVigente(p); // VIP vigente: calendario, comunidad, journal y noticias
  const vigente = !!p.vence && p.vence >= hoyPY();
  const bono = p.plan === "gratis" && !!p.calendario_bono_hasta && p.calendario_bono_hasta >= hoyPY();
  // Gratuito nuevo (nunca pagó): cursos marcados como gratuitos, tutoriales, broker, Journal, Noticias y, del calendario, solo la sesión de Nueva York de los miércoles.
  const nuevo = !admin && p.plan === "gratis" && !p.es_alumno;
  const calCompleto = admin || (p.plan !== "gratis" && vigente) || bono || ov.has("calendario");
  return {
    admin,
    miembro: vip,
    cursos: miembro || ov.has("cursos"),
    calendario: calCompleto || nuevo,
    soloMiercolesNY: nuevo && !calCompleto,
    tutoriales: true, // libre también para el plan gratuito
    comunidad: vip || ov.has("comunidad"),
    journal: vip || ov.has("journal"),
    noticias: vip || ov.has("noticias") || nuevo,
  };
});

export type Estado = { clave: "gratis" | "sin" | "activo" | "porvencer" | "vencido"; texto: string };

// Estado de la membresía según la fecha de vencimiento del calendario.
export function estadoMembresia(p: { plan: string; vence: string | null; es_alumno?: boolean }): Estado {
  if (p.plan === "gratis") {
    // VIP que venció: pasó solo a gratuito alumno pero conserva `vence` como historial; sigue contando como vencido
    if (p.es_alumno && p.vence && p.vence < hoyPY()) return { clave: "vencido", texto: "Vencido · gratuito alumno" };
    return { clave: "gratis", texto: p.es_alumno ? "Gratuito alumno" : "Gratuito nuevo" };
  }
  if (!p.vence) return { clave: "sin", texto: "Sin calendario" };
  const hoy = hoyPY();
  if (p.vence < hoy) return { clave: "vencido", texto: "Vencido" };
  const lim = new Date(hoy + "T00:00:00Z");
  lim.setUTCDate(lim.getUTCDate() + 7);
  if (p.vence <= lim.toISOString().slice(0, 10)) return { clave: "porvencer", texto: "Por vencer" };
  return { clave: "activo", texto: "Activo" };
}
