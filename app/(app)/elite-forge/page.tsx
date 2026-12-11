export const dynamic = "force-dynamic";

// Elite Forge: pantalla de intriga ("Próximamente") con la animación del escritorio (public/elite-forge-animacion.html).
const CSS = `
.forge{max-width:1000px;margin:8px auto 0;text-align:center;padding:18px 18px 44px;overflow:hidden}
.forge .foto{display:block;width:70%;aspect-ratio:3/2;height:auto;border:0;border-radius:16px;margin:0 auto 26px;background:#071424}
.forge .pill{display:inline-block;margin:0;font-size:15px;padding:8px 20px}
@media (max-width:760px){.forge{padding:12px 12px 32px}.forge .foto{width:100%;margin-bottom:22px}}
`;

export default function EliteForge() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <section className="box forge">
        <iframe className="foto" src="/elite-forge-animacion.html" title="ELITE FORGE: Chispa animado" scrolling="no" loading="lazy" />
        <span className="pill">Próximamente</span>
      </section>
    </>
  );
}
