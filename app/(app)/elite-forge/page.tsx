export const dynamic = "force-dynamic";

// Elite Forge: pantalla de intriga ("Próximamente") con la imagen del escritorio (public/elite-forge-noche.jpg).
const CSS = `
.forge{max-width:1000px;margin:8px auto 0;text-align:center;padding:18px 18px 44px;overflow:hidden}
.forge .foto{display:block;width:70%;height:auto;border-radius:16px;margin:0 auto 26px}
.forge .pill{display:inline-block;margin:0;font-size:15px;padding:8px 20px}
@media (max-width:760px){.forge{padding:12px 12px 32px}.forge .foto{width:100%;margin-bottom:22px}}
`;

export default function EliteForge() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <section className="box forge">
        <img className="foto" src="/elite-forge-noche.jpg" alt="ELITE FORGE: una plataforma que está por llegar" width={1536} height={1024} />
        <span className="pill">Próximamente</span>
      </section>
    </>
  );
}
