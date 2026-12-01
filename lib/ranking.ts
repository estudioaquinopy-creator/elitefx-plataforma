// Calendario del ranking: cada ranking mensual cierra el ÚLTIMO VIERNES del mes a las 23:59 (hora de Paraguay).
// Lo que se publica desde el sábado siguiente cuenta para el ranking del mes que viene.
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

// Último viernes del mes "AAAA-MM" → "AAAA-MM-DD".
export function ultimoViernes(mes: string): string {
  const [y, m] = mes.split("-").map(Number);
  const ult = new Date(Date.UTC(y, m, 0));
  const atras = (ult.getUTCDay() + 2) % 7; // viernes = 5
  return new Date(Date.UTC(y, m - 1, ult.getUTCDate() - atras)).toISOString().slice(0, 10);
}

// Mes ("AAAA-MM") del ranking que está corriendo en la fecha "AAAA-MM-DD" (hora PY).
export function mesDeRanking(hoy: string): string {
  const m = hoy.slice(0, 7);
  if (hoy <= ultimoViernes(m)) return m;
  const t = Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7));
  return Math.floor(t / 12) + "-" + String((t % 12) + 1).padStart(2, "0");
}

// Momento exacto del cierre: el sábado a las 00:00 de Paraguay (fin del viernes).
export function cierreISO(mes: string): string {
  const v = ultimoViernes(mes);
  const [y, m, d] = v.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10) + "T00:00:00-03:00";
}

// "viernes 27 de noviembre"
export function textoFecha(f: string): string {
  const [y, m, d] = f.split("-").map(Number);
  return DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] + " " + d + " de " + MESES[m - 1];
}

// Premios en USDT del 1.º, 2.º y 3.º puesto a partir del ajuste "ranking_premios" (por defecto 200, 100 y 50).
export function premiosRanking(texto: string | undefined | null): number[] {
  const p = (texto ?? "").split(",").map((x) => Number(x.trim().replace(",", "."))).filter((n) => Number.isFinite(n) && n > 0);
  return [p[0] ?? 200, p[1] ?? 100, p[2] ?? 50];
}

// Puntos que suma cada certificado (por defecto 10; se cambia con el ajuste "ranking_pts_certificado").
export function puntosLiquidReal(texto: string | undefined | null): number {
  return /^\s*\d{1,3}\s*$/.test(texto ?? "") ? Number((texto as string).trim()) : 0; // ya no se usa: la cuenta aprobada da todos los puntos
}

export function puntosLiquid(texto: string | undefined | null): number {
  return /^\s*\d{1,3}\s*$/.test(texto ?? "") ? Number((texto as string).trim()) : 20;
}

export function puntosFoto(texto: string | undefined | null): number {
  return /^\s*\d{1,3}\s*$/.test(texto ?? "") ? Number((texto as string).trim()) : 5;
}

export function puntosCertificado(texto: string | undefined | null): number {
  return /^\s*\d{1,3}\s*$/.test(texto ?? "") ? Number((texto as string).trim()) : 10;
}

// Descuento INTERNO a quienes terminaron en el Top 3 del mes anterior (no se muestra a los alumnos): el primer mes seguido se descuenta penalTop3 % (por defecto 80),
// y por cada mes seguido que repiten en el Top 3 se suma penalPaso % (por defecto 5: 80, 85, 90) hasta penalMax % (por defecto 90). Si un mes no terminan en el Top 3, se corta la racha.
// El cálculo está en la base (migración 0086, ranking_penalizados). Rige desde el ranking de diciembre de 2026. Estas funciones solo leen los ajustes para el formulario del administrador.
export const PENAL_DESDE = "2026-12";
function pctAjuste(texto: string | undefined | null, defecto: number): number {
  const n = /^\s*\d{1,3}\s*$/.test(texto ?? "") ? Number((texto as string).trim()) : defecto;
  return Math.min(100, n);
}
export function penalTop3(texto: string | undefined | null): number { return pctAjuste(texto, 80); }
export function penalPaso(texto: string | undefined | null): number { return pctAjuste(texto, 5); }
export function penalMax(texto: string | undefined | null): number { return pctAjuste(texto, 90); }
export function penal410(texto: string | undefined | null): number { return pctAjuste(texto, 50); }
export function penal1120(texto: string | undefined | null): number { return pctAjuste(texto, 20); }

// Sorteo anual: puntos por boleto (por defecto 50), meses mínimos con puntos (por defecto 6) y premio.
export function sorteoCfg(aj: Record<string, string>): { ptsBoleto: number; minMeses: number; premio: string } {
  const n = (t: string | undefined, d: number, min: number) => (/^\s*\d{1,3}\s*$/.test(t ?? "") ? Math.max(min, Number((t as string).trim())) : d);
  return { ptsBoleto: n(aj.sorteo_pts_boleto, 50, 1), minMeses: n(aj.sorteo_min_meses, 6, 1), premio: (aj.sorteo_premio ?? "").trim() || "Notebook para trading" };
}
