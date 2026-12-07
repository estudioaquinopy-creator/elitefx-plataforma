import { redirect } from "next/navigation";
import { perfilActual, hoyPY } from "@/lib/sesion";
import { leerAjustes } from "@/lib/ajustes";
import { EXNESS_URL, exnessPendiente } from "@/lib/exness";
import FormExness from "@/components/FormExness";

export const dynamic = "force-dynamic";

// Paso obligatorio para los gratuitos: validar la cuenta de Exness (cliente de ELITE FX) para activar el VIP.
export default async function Exness() {
  const perfil = await perfilActual();
  const aj = await leerAjustes();
  const { pendiente, existente } = exnessPendiente(perfil, aj);
  if (!pendiente) redirect("/inicio");
  const meses = aj.exness_vip_meses || "3";
  const hasta = aj.exness_oferta_hasta || "2026-12-31";
  const oferta = existente && hoyPY() <= hasta; // el texto de la oferta solo se muestra hasta la fecha; la pantalla es obligatoria siempre
  const [y, m, d] = hasta.split("-").map(Number);
  const fechaOferta = new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("es-PY", { timeZone: "UTC", day: "numeric", month: "long" });
  return (
    <main className="center">
      <div className="card">
        <div className="logo"><img src="/logo-elitefx.png" alt="ELITE FX · Trading de Alta Precisión" /></div>
        {perfil.exness_verificado_at ? (
          <>
            <h1>Renueva tu acceso VIP</h1>
            <p className="sub">Tu acceso VIP venció. Para renovarlo, vuelve a validar tu cuenta de Exness: escribe el correo con el que la creaste y, si sigues siendo cliente nuestro, te damos otros <b>{meses} meses de VIP</b>.</p>
          </>
        ) : oferta ? (
          <>
            <h1>¿Ya eres cliente de Exness?</h1>
            <p className="sub">Si ya tienes tu cuenta de Exness abierta con nuestro enlace, escribe aquí el correo con el que la creaste. Hasta el <b>{fechaOferta}</b> te damos <b>gratis {meses} meses de sesiones de trading en vivo</b> y <b>1 año de acceso a la plataforma</b>. Solo necesitas ser cliente de Exness y haber hecho un depósito mínimo de <b>US$ 100</b>.</p>
          </>
        ) : (
          <>
            <h1>Valida tu cuenta de Exness</h1>
            <p className="sub">Para entrar a la plataforma necesitas ser cliente de Exness con nuestro enlace y haber hecho un depósito mínimo de <b>US$ 100</b>. Escribe aquí el correo de tu cuenta de Exness y activamos tu acceso <b>VIP por {meses} meses</b> con todos los beneficios.</p>
          </>
        )}
        <FormExness />
        <p className="sub" style={{ marginTop: 18 }}>¿Todavía no tienes cuenta de Exness?</p>
        <a className="btn" href={EXNESS_URL} target="_blank" rel="noopener noreferrer" style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "#FFD400", backgroundImage: "none", color: "#111", fontWeight: 800 }}>Abrir cuenta en Exness</a>
        <form action="/auth/salir" method="post" style={{ marginTop: 16, textAlign: "center" }}>
          <button className="lk" type="submit">Cerrar sesión</button>
        </form>
      </div>
    </main>
  );
}
