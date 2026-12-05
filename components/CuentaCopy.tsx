"use client";
import { useEffect, useState } from "react";

const dos = (n: number) => String(n).padStart(2, "0");

// Cuenta regresiva hasta el inicio del copy trading. compacto = línea pequeña para el menú lateral (desaparece al empezar).
export default function CuentaCopy({ inicio, compacto = false }: { inicio: string; compacto?: boolean }) {
  const [ahora, setAhora] = useState<number | null>(null);
  useEffect(() => {
    setAhora(Date.now());
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const total = ahora === null ? null : Math.max(0, Math.floor((new Date(inicio).getTime() - ahora) / 1000));
  const d = total === null ? 0 : Math.floor(total / 86400);
  const h = total === null ? 0 : Math.floor((total % 86400) / 3600);
  const m = total === null ? 0 : Math.floor((total % 3600) / 60);
  const s = total === null ? 0 : total % 60;
  if (compacto) {
    if (total === null || total === 0) return null;
    return <small style={{ fontSize: 11, opacity: 0.85, fontVariantNumeric: "tabular-nums" }} title="Tiempo para el inicio del copy trading">⏱ {d > 0 ? d + "d " : ""}{dos(h)}:{dos(m)}:{dos(s)}</small>;
  }
  if (total === 0) return <p style={{ margin: "6px 0 0" }}><b>¡El copy trading ya comenzó!</b></p>;
  const caja = (n: number, et: string) => (
    <div style={{ textAlign: "center", minWidth: 64 }}>
      <b style={{ fontSize: 32, fontVariantNumeric: "tabular-nums", display: "block", lineHeight: 1.1 }}>{total === null ? "--" : dos(n)}</b>
      <small className="mu">{et}</small>
    </div>
  );
  return (
    <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", margin: "6px 0 4px" }} aria-label="Tiempo que falta para el inicio del copy trading">
      {caja(d, d === 1 ? "día" : "días")}{caja(h, "horas")}{caja(m, "min")}{caja(s, "seg")}
    </div>
  );
}
