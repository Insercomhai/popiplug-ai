import Link from 'next/link';
import SiteHeader from './SiteHeader';

const clientLogos = ['Amazon', 'Meta', 'BMW', 'Shopify', 'Hyundai', 'Varibus', 'Acme'];

const examples = [
  ['High Conversion Ads', 'Crie anuncios de produto com movimento, locucao e cenas de alta conversao.', 'can'],
  ['Company Mission & Values', 'Transforme valores de marca em videos institucionais com apresentador IA.', 'mission'],
  ['Color Video for Retail', 'Gere videos para lojas, franquias e campanhas locais em escala.', 'retail'],
  ['Product Sharing', 'Mostre produtos com cenas curtas, rosto humano e narrativa convincente.', 'beauty']
];

const reasons = [
  'Producao humana assistida por IA para manter consistencia de marca.',
  'Workflow rapido para anuncios, apresentacoes, treinamento e e-commerce.',
  'Escala para criar centenas de variacoes por idioma, produto ou publico.'
];

const faqs = [
  'What is Popiplug Production?',
  'Why is Popiplug Production useful?',
  'Will it be based on my brand style?',
  'Can I generate video content for multiple products?',
  'How long does a project take?'
];

export default function ProductionPage() {
  return (
    <>
      <SiteHeader />
      <main className="productionPage">
        <section className="productionHero">
          <div className="productionHeroMedia">
            <span className="prodFrame left" />
            <span className="prodFrame center" />
            <span className="prodFrame right" />
          </div>
          <h1>Popiplug Production</h1>
          <p>Crie videos comerciais, institucionais e criativos de marketing com uma equipe IA preparada para escala.</p>
          <div className="productionHeroActions">
            <Link href="/contact-sales">Entrar em contacto</Link>
            <Link href="/pt-pt/apps/popiplug-production/edit">Abrir studio</Link>
          </div>
          <div className="clientLogoRail">
            {clientLogos.map((logo) => <span key={logo}>{logo}</span>)}
          </div>
        </section>

        <section className="productionSection howItWorks">
          <h2>How It Works</h2>
          <div className="productionSteps">
            <article>
              <span>1</span>
              <div className="stepVisual portrait" />
              <h3>Envie sua ideia ou produto</h3>
              <p>Forneca roteiro, imagens, produto, persona ou referencias da campanha.</p>
            </article>
            <article>
              <span>2</span>
              <div className="stepVisual dashboard" />
              <h3>Escolha formato e estilo</h3>
              <p>Defina duracao, idioma, avatar, cena, canal e variacoes criativas.</p>
            </article>
            <article>
              <span>3</span>
              <div className="stepVisual final" />
              <h3>Receba videos prontos</h3>
              <p>Baixe assets prontos para campanha, redes sociais, treinamento e vendas.</p>
            </article>
          </div>
          <div className="productionBanner">Professional Human Edited Content: Authentic, Natural, and Engaging.</div>
        </section>

        <section className="productionSection">
          <h2>Why use Popiplug Production?</h2>
          <div className="reasonGrid">
            {reasons.map((reason) => (
              <article key={reason}>
                <span>✦</span>
                <p>{reason}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="productionSection exampleProducts">
          <h2>Example Products</h2>
          <div className="exampleList">
            {examples.map(([title, copy, tone]) => (
              <article key={title}>
                <div className={`exampleVisual ${tone}`} />
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                  <Link href="/contact-sales">Consultar projeto</Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="productionStats">
          <article><strong>10M+</strong><span>Marketing assets</span></article>
          <article><strong>73K+</strong><span>Campanhas criadas</span></article>
          <article><strong>300M+</strong><span>Visualizacoes geradas</span></article>
        </section>

        <section className="productionSection pricingBand">
          <h2>Precos</h2>
          <div>
            <article><strong>250</strong><span>videos/mês</span></article>
            <article><strong>150</strong><span>assets sociais</span></article>
            <article><strong>150</strong><span>produtos/mês</span></article>
            <article><strong>75</strong><span>campanhas</span></article>
          </div>
        </section>

        <section className="productionSection contentShowcase">
          <h2>Personalize o seu conteudo<br />De vida as suas ideias em segundos</h2>
          <article>
            <div className="showcaseVideo" />
            <div>
              <span>Video Avatar</span>
              <h3>Crie conteudo envolvente com o nosso gerador de avatares de IA</h3>
              <p>Use avatares, scripts, dublagem e cenas para transformar texto em comunicacao profissional.</p>
              <Link href="/pt-pt/apps/avatar-video/edit">Abrir Avatar Video</Link>
            </div>
          </article>
        </section>

        <section className="productionSection whyChoose">
          <h2>Porque escolher Popiplug</h2>
          <article>
            <div>
              <h3>Enterprise-grade Diffusion-based Video Synthesis Platform</h3>
              <p>Uma base preparada para fluxos de video, imagem, avatar, dublagem, campanha e moderacao.</p>
            </div>
            <div className="whyVisual" />
          </article>
          <ul>
            <li>API-driven Scalability & Workflow Integration</li>
            <li>SOC2 compliant infrastructure</li>
            <li>Enterprise-grade Cloudinary inference</li>
          </ul>
        </section>

        <section className="productionCta">
          <div>
            <h2>Ready to try the most realistic AI face swap online?</h2>
            <p>Use POPIPLUG AI para criar videos, campanhas e assets com controle profissional.</p>
            <Link href="/signup">Comecar agora</Link>
          </div>
          <div className="ctaFaces" />
        </section>

        <section className="productionSection newsSection">
          <h2>Nas noticias</h2>
          <div>
            {[1, 2, 3].map((item) => (
              <article key={item}>
                <div />
                <h3>Popiplug AI acelera a criacao de videos comerciais.</h3>
                <p>Noticias, campanhas e atualizacoes do ecossistema de producao IA.</p>
              </article>
            ))}
          </div>
        </section>

        <section className="productionSection faqSection">
          <h2>FAQ</h2>
          <div>
            {faqs.map((faq) => <button type="button" key={faq}>{faq}<span>+</span></button>)}
          </div>
        </section>

        <footer className="productionFooter">
          <strong>POPIPLUG AI</strong>
          <div>
            <span>Products</span>
            <span>Resources</span>
            <span>Company</span>
            <span>API</span>
          </div>
        </footer>
      </main>
    </>
  );
}
