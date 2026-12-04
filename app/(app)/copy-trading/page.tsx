import { perfilActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";

// Copy trading: por ahora solo un anuncio ("Próximamente") con una imagen ya desenfocada (public/copy-trading.jpg; el archivo mismo está borroso, no es solo un efecto de CSS).
export default async function CopyTrading() {
  await perfilActual();
  return (
    <>
      <h1>Copy trading</h1>
      <section className="box" style={{ textAlign: "center", padding: "36px 20px", maxWidth: 640, margin: "0 auto" }}>
        <img src="/copy-trading.jpg" alt="Vista previa borrosa de una curva de resultados" style={{ width: "100%", height: "auto", borderRadius: 14, marginBottom: 20, display: "block" }} />
        <span className="pill" style={{ display: "inline-block", marginBottom: 14 }}>Próximamente</span>
        <h2 style={{ margin: "0 0 10px" }}>Estamos preparando el mejor servicio de copy trading</h2>
        <p className="mu" style={{ margin: 0, lineHeight: 1.6 }}>
          Muy pronto podrás copiar las operaciones de nuestro equipo directamente en tu cuenta. Estamos afinando cada detalle para ofrecerte una experiencia clara, segura y de la más alta calidad. Te avisaremos apenas esté disponible.
        </p>
      </section>
    </>
  );
}
