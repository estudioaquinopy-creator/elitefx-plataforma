import { perfilActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";

// Copy trading: por ahora solo un anuncio ("Próximamente"). Para agregar una imagen, súbela a public/ y ponla en <img src="/copy-trading.png" />.
export default async function CopyTrading() {
  await perfilActual();
  return (
    <>
      <h1>Copy trading</h1>
      <section className="box" style={{ textAlign: "center", padding: "36px 20px", maxWidth: 640, margin: "0 auto" }}>
        <span className="pill" style={{ display: "inline-block", marginBottom: 14 }}>Próximamente</span>
        <h2 style={{ margin: "0 0 10px" }}>Estamos preparando el mejor servicio de copy trading</h2>
        <p className="mu" style={{ margin: 0, lineHeight: 1.6 }}>
          Muy pronto podrás copiar las operaciones de nuestro equipo directamente en tu cuenta. Estamos afinando cada detalle para ofrecerte una experiencia clara, segura y de la más alta calidad. Te avisaremos apenas esté disponible.
        </p>
      </section>
    </>
  );
}
