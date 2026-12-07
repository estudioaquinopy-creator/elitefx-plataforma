import { redirect } from "next/navigation";
import Link from "next/link";
import { perfilActual } from "@/lib/sesion";
import { leerAjustes } from "@/lib/ajustes";
import { EXNESS_URL, exnessEstado } from "@/lib/exness";
import FormExness from "@/components/FormExness";

export const dynamic = "force-dynamic";

// Promoción de Exness (hasta el 31/12/2026): el gratuito (nuevo o alumno) llega aquí obligado; el VIP puede entrar desde el aviso de Inicio.
export default async function Exness() {
  const perfil = await perfilActual();
  const aj = await leerAjustes();
  const est = exnessEstado(perfil, aj);
  if (!est.puede && perfil.rol !== "admin") redirect("/inicio");
  const meses = aj.exness_vip_meses || "3";
  const hasta = aj.exness_oferta_hasta || "2026-12-31";
  const [y, m, d] = hasta.split("-").map(Number);
  const fechaOferta = new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("es-PY", { timeZone: "UTC", day: "numeric", month: "long" });
  return (
    <main className="center">
      <div className="card">
        <div className="logo"><img src="/logo-elitefx.png" alt="ELITE FX · Trading de Alta Precisión" /></div>
        <h1>Gánate {meses} meses de acceso a las sesiones de trading en vivo</h1>
        <ul className="sub" style={{ textAlign: "left", paddingLeft: 20, lineHeight: 1.7 }}>
          <li><b>{meses} meses de acceso</b> a las sesiones de trading en vivo</li>
          <li><b>Comisiones de US$ 3,35</b> por cada lote operado en oro</li>
          <li><b>Acceso prioritario</b> al lanzamiento de Elite Forge</li>
        </ul>
        <p className="sub">Verifica tu cuenta de Exness: escribe aquí el correo con el que la creaste. Debe estar abierta con <b>nuestro enlace de referido</b> y con un <b>depósito mínimo de US$ 100</b>. Promoción válida hasta el <b>{fechaOferta}</b>.</p>
        <FormExness />
        <p className="sub" style={{ marginTop: 18 }}>¿Todavía no tienes cuenta de Exness?</p>
        <a className="btn" href={EXNESS_URL} target="_blank" rel="noopener noreferrer" style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "#FFD400", backgroundImage: "none", color: "#111", fontWeight: 800 }}>Abrir cuenta en Exness</a>
        {est.bloquea ? (
          <form action="/auth/salir" method="post" style={{ marginTop: 16, textAlign: "center" }}>
            <button className="lk" type="submit">Cerrar sesión</button>
          </form>
        ) : (
          <p style={{ marginTop: 16, textAlign: "center" }}><Link className="lk" href="/inicio">Volver al inicio</Link></p>
        )}
      </div>
    </main>
  );
}
