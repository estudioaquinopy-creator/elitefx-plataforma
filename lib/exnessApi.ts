import { createHash, createPrivateKey, randomUUID, sign, type KeyObject } from "node:crypto";

// Cliente mínimo (solo servidor) de la API de partners de Exness: https://www.exness-api.com/partnership
// Variables de entorno en Vercel: EXN_API_BASE_URL (origen HTTPS de la API de Partnership), EXN_API_KEY, EXN_PRIVATE_KEY (PEM PKCS#8 o los 128 caracteres hex que entrega Exness).
// La clave es de SOLO LECTURA (partnership.all:read). Nunca en el repositorio ni en el chat.

export type ResultadoAfiliacion = { afiliado: boolean; clientUid: string | null; cuentas: string[] };
export type DatosCliente = { ftdRecibido: boolean; ftdAmount: number | null; depositAmount: number | null; kycPasado: boolean };

function cargarClave(): KeyObject {
  const bruta = (process.env.EXN_PRIVATE_KEY ?? "").trim().replace(/\\n/g, "\n");
  if (!bruta) throw new Error("Falta EXN_PRIVATE_KEY");
  if (/^[0-9a-fA-F]{128}$/.test(bruta)) {
    // 64 bytes = semilla (32) + clave pública (32): se arma el PKCS#8 con la semilla.
    const semilla = Buffer.from(bruta.slice(0, 64), "hex");
    return createPrivateKey({ key: Buffer.concat([Buffer.from("302e020100300506032b657004220420", "hex"), semilla]), format: "der", type: "pkcs8" });
  }
  return createPrivateKey(bruta);
}

function cabeceras(apiKey: string, clave: KeyObject, metodo: string, ruta: string, cuerpo: Buffer, idem: string) {
  const timestamp = Date.now();
  const payload = Buffer.from(JSON.stringify({
    api_key: apiKey, idempotency_key: idem, timestamp, sign_version: 1,
    method: metodo, path: ruta, body_hash: createHash("sha256").update(cuerpo).digest("base64url"),
  }));
  return {
    "EXN-API-KEY": apiKey,
    "EXN-IDEMPOTENCY-KEY": idem,
    "EXN-TIMESTAMP": String(timestamp),
    "EXN-SIGN-VERSION": "1",
    "EXN-DATA": payload.toString("base64url"),
    "EXN-SIGN": sign(null, payload, clave).toString("base64url"),
  } as Record<string, string>;
}

async function llamar(metodo: "GET" | "POST", ruta: string, body?: unknown, idem = ""): Promise<{ status: number; json: any }> {
  const base = (process.env.EXN_API_BASE_URL ?? "").trim().replace(/\/+$/, "");
  const apiKey = (process.env.EXN_API_KEY ?? "").trim();
  if (!base || !apiKey) throw new Error("Falta EXN_API_BASE_URL o EXN_API_KEY");
  const cuerpo = body === undefined ? Buffer.alloc(0) : Buffer.from(JSON.stringify(body));
  const res = await fetch(base + ruta, {
    method: metodo,
    headers: { ...cabeceras(apiKey, cargarClave(), metodo, ruta, cuerpo, idem), ...(cuerpo.length ? { "Content-Type": "application/json" } : {}) },
    body: cuerpo.length ? cuerpo : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  const texto = await res.text();
  let json: any = null;
  try { json = JSON.parse(texto); } catch { /* no es JSON */ }
  return { status: res.status, json };
}

// ¿Este correo es cliente nuestro en Exness? (POST /v1/partnership/affiliation; es de lectura aunque use POST.)
export async function consultarAfiliacion(email: string): Promise<ResultadoAfiliacion> {
  let r = await llamar("POST", "/v1/partnership/affiliation", { email });
  // Por si la API exige una clave de idempotencia no vacía en este POST, se reintenta una vez con una.
  if (r.status === 400 && r.json && r.json.code === 3001) r = await llamar("POST", "/v1/partnership/affiliation", { email }, randomUUID());
  if (r.status !== 200 || !r.json || typeof r.json !== "object") throw new Error("Exness respondió " + r.status);
  const j = r.json;
  const afiliado = j.affiliation === true || j.affiliated === true || j.is_affiliated === true;
  const clientUid = typeof j.client_uid === "string" && j.client_uid ? j.client_uid : null;
  const cuentas = Array.isArray(j.accounts) ? j.accounts.map((c: unknown) => String(c)) : [];
  return { afiliado, clientUid, cuentas };
}

// Estado del cliente en el reporte de clientes (primer depósito y KYC). Los montos vienen como rangos (códigos), no en dólares.
export async function consultarCliente(clientUid: string): Promise<DatosCliente | null> {
  const ruta = "/v1/partnership/reports/clients?client_uid=" + encodeURIComponent(clientUid) + "&limit=1";
  const r = await llamar("GET", ruta);
  if (r.status !== 200 || !r.json) throw new Error("Exness respondió " + r.status);
  const fila = (Array.isArray(r.json.data) ? r.json.data[0] : Array.isArray(r.json) ? r.json[0] : null) as Record<string, unknown> | null;
  if (!fila) return null;
  const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v !== "" && !Number.isNaN(Number(v)) ? Number(v) : null);
  return { ftdRecibido: fila.ftd_received === true, ftdAmount: num(fila.ftd_amount), depositAmount: num(fila.deposit_amount), kycPasado: fila.kyc_passed === true };
}
