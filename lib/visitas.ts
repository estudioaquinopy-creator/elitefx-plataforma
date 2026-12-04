// Visitas a las oficinas y reuniones virtuales: miércoles, jueves y viernes, turnos de 1 hora entre las 8:00 y las 17:00 (el último empieza a las 16:00).
export const HORAS = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"];
export const TEMAS = ["Cargar brokers", "Configurar MetaTrader", "Dudas de la estrategia", "Revisar mi operativa", "Otro"];

// Días de atención (getUTCDay): 3 = miércoles, 4 = jueves, 5 = viernes. Si cambias esto, cambia también el check `visitas_dias` de la base (migración 0090).
export const DIAS_VISITA = [3, 4, 5];
export const TXT_DIAS_VISITA = "miércoles, jueves y viernes";
export const esDiaVisita = (fecha: string) => /^\d{4}-\d{2}-\d{2}$/.test(fecha) && DIAS_VISITA.includes(new Date(fecha + "T12:00:00Z").getUTCDay());

// Próximos días de atención a partir de mañana (hoy = "YYYY-MM-DD" hora de Paraguay): n fechas (8 semanas ≈ 24).
export function proximosDias(hoy: string, n = 24): string[] {
  const [y, m, d] = hoy.split("-").map(Number);
  const out: string[] = [];
  for (let i = 1; out.length < n && i < 120; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d + i));
    if (DIAS_VISITA.includes(dt.getUTCDay())) out.push(dt.toISOString().slice(0, 10));
  }
  return out;
}

export function fechaLarga(iso: string): string {
  return new Date(iso + "T12:00:00Z").toLocaleDateString("es-PY", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
}

export const horaCorta = (h: string) => h.slice(0, 5);

// Número de WhatsApp en formato internacional (Paraguay por defecto).
export function whatsapp(tel: string | null | undefined): string {
  const d = (tel ?? "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("595")) return d;
  if (d.startsWith("0")) return "595" + d.slice(1);
  return d.length <= 9 ? "595" + d : d;
}

// ¿La visita todavía no terminó? Cada turno dura 1 hora (hora de Paraguay, UTC-3): a las 15:00 el turno termina a las 16:00.
export function visitaVigente(fecha: string, hora: string, ahora: number = Date.now()): boolean {
  const fin = new Date(fecha + "T" + hora.slice(0, 5) + ":00-03:00").getTime() + 3600000;
  return Number.isNaN(fin) ? fecha >= new Date(ahora - 3 * 3600000).toISOString().slice(0, 10) : ahora < fin;
}

// Ajuste `visitas_educadores`: ids de los administradores que reciben reuniones y visitas (educadores), separados por coma. Vacío = todos los administradores.
export const esEducador = (ajuste: string | undefined | null, id: string) => {
  const ids = (ajuste ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  return ids.length === 0 || ids.includes(id);
};
