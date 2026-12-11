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

// Premios en USDT por puesto a partir del ajuste "ranking_premios".
// Hasta el ranking de diciembre de 2026: 3 premios (por defecto 200, 100 y 50 = US$ 350).
// Desde el ranking de ENERO de 2027 (el que corre desde el sábado siguiente al último viernes de diciembre): los mismos US$ 350 repartidos entre los 5 primeros
// (por defecto 150, 100, 50, 30 y 20); si el ajuste guardado trae 5 valores, se usan esos. Los meses cerrados conservan sus 3 premios porque el cálculo depende del mes del ranking.
// El ranking de enero ya corre desde el 26/12, pero los 5 premios rigen recién desde el 1 de enero de 2027 (hora de Paraguay, `hoy` = "AAAA-MM-DD").
export const PREMIOS_5_DESDE = "2027-01-01";
export function premiosRanking(texto: string | undefined | null, mes?: string, hoy?: string): number[] {
  const p = (texto ?? "").split(",").map((x) => Number(x.trim().replace(",", "."))).filter((n) => Number.isFinite(n) && n > 0);
  if (mes && mes >= PREMIOS_5_DESDE.slice(0, 7) && (hoy ?? "") >= PREMIOS_5_DESDE) return p.length >= 5 ? p.slice(0, 5) : [150, 100, 50, 30, 20];
  return [p[0] ?? 200, p[1] ?? 100, p[2] ?? 50];
}

export function puntosFoto(texto: string | undefined | null): number {
  return /^\s*\d{1,3}\s*$/.test(texto ?? "") ? Number((texto as string).trim()) : 5;
}

// Puntos por validar la cuenta de Exness (migración 0092; ajuste `ranking_pts_exness`, 30 por defecto; 0 = no suma).
export function puntosExness(texto: string | undefined | null): number {
  return /^\s*\d{1,3}\s*$/.test(texto ?? "") ? Number((texto as string).trim()) : 30;
}

// Puntos extra por un resultado de la cuenta de Exness confirmado por un administrador (migración 0093; ajuste `ranking_pts_exness_res`, 5 por defecto).
export function puntosExnessRes(texto: string | undefined | null): number {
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

