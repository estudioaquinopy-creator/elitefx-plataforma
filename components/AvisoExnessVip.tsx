import Link from "next/link";

// Aviso de la promoción de Exness para el VIP vigente que aún no validó su cuenta: arriba de Inicio, no bloquea nada (hasta el 31/12/2026).
export default function AvisoExnessVip() {
  return (
    <section className="box" role="status" style={{ marginBottom: 16, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", justifyContent: "space-between" }}>
      <div style={{ flex: "1 1 320px" }}>
        <b>🎁 Promoción hasta el 31 de diciembre</b>
        <p className="mu" style={{ margin: "4px 0 0", lineHeight: 1.5 }}>Verifica tu cuenta de Exness y gánate 3 meses más de acceso a las sesiones de trading en vivo, comisiones de US$ 3,35 por cada lote operado en oro y acceso prioritario al lanzamiento de Elite Forge. Requisitos: cuenta abierta con nuestro enlace de referido y un depósito mínimo de US$ 100.</p>
      </div>
      <Link className="btn sd" href="/exness" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>Verificar mi cuenta</Link>
    </section>
  );
}
