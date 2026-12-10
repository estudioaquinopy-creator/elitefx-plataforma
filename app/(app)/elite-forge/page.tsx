export const dynamic = "force-dynamic";

// Elite Forge: pantalla de intriga ("Próximamente") con la imagen del escritorio (public/elite-forge.jpg).
const CSS = `
.forge{max-width:1000px;margin:8px auto 0;text-align:center;padding:18px 18px 44px;overflow:hidden}
.forge .foto{display:block;width:100%;height:auto;border-radius:16px;margin:0 0 30px}
.forge h1{margin:0 0 8px;font-size:34px;letter-spacing:.14em;text-transform:uppercase}
.forge .pill{display:inline-block;margin:0 0 20px}
.forge .lema{font-size:21px;font-weight:600;margin:0 0 10px}
.forge .txt{max-width:460px;margin:0 auto;line-height:1.65}
@media (max-width:760px){.forge{padding:12px 12px 32px}.forge h1{font-size:26px}.forge .foto{margin-bottom:22px}}
`;

export default function EliteForge() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <section className="box forge">
        <img className="foto" src="/elite-forge.jpg" alt="ELITE FORGE: una plataforma que está por llegar" width={1800} height={1200} />
        <h1>ELITE FORGE</h1>
        <span className="pill">Próximamente</span>
        <p className="lema">Algo se está forjando.</p>
        <p className="mu txt">Estamos construyendo lo próximo de ELITE FX. Muy pronto sabrás de qué se trata.</p>
      </section>
    </>
  );
}
