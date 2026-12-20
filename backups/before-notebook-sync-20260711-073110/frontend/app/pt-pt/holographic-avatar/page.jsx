import Link from 'next/link';
import SiteHeader from '../../../components/SiteHeader';

const useCases = [
  ['Retalho e engajamento do cliente', 'Receba visitantes em lojas, shoppings e eventos com um apresentador holografico sempre disponivel.', 'retail'],
  ['Educacao e Formacao', 'Transforme treinamentos e aulas em experiencias imersivas com instrutores virtuais em escala.', 'education'],
  ['Entretenimento e eventos ao vivo', 'Crie presencas digitais para shows, lancamentos, feiras e experiencias VIP.', 'stage'],
  ['Museus e Exposicoes', 'Conte historias com personagens historicos, guias virtuais e narrativas interativas.', 'museum'],
  ['Ambientes Corporativos Virtuais', 'Use porta-vozes digitais para recepcao, onboarding, reunioes e comunicacao interna.', 'corporate']
];

const faqs = [
  'O que exatamente e a tecnologia Holographic Avatar?',
  'Requer hardware especial?',
  'O avatar holografico pode aparecer de forma interativa?',
  'O avatar pode ser personalizado?',
  'Onde posso utilizar?',
  'Quanto custa o display holografico POPIPLUG?'
];

export default function HolographicAvatarPage() {
  return (
    <>
      <SiteHeader />
      <main className="holoPage">
        <section className="holoHero">
          <p className="eyebrow">POPIPLUG AI</p>
          <h1>Immersive AI Avatars<br />Real-Time. Real Impact.<br />Anywhere</h1>
          <p>Leve avatares digitais para lojas, eventos, educacao, museus e ambientes corporativos com presenca visual premium.</p>
          <div className="holoHeroActions">
            <Link href="/contact-sales">Ver demonstracao</Link>
            <Link href="/pt-pt/apps/avatar-video/edit">Criar avatar</Link>
          </div>
          <div className="holoStage">
            <span className="holoAudience left" />
            <span className="holoAudience right" />
            <span className="holoTube primary"><i /></span>
            <span className="holoTube secondary"><i /></span>
            <span className="holoRing" />
          </div>
          <div className="holoOffer">
            <strong>Unlimited Mode: 30% OFF</strong>
            <span>Avatares, videos e assets em uma plataforma profissional.</span>
            <Link href="/pt-pt/pricing">Try Unlimited Mode</Link>
          </div>
        </section>

        <section className="holoIntro holoSection">
          <div>
            <h2>O que e Popiplug Holographic Avatar?</h2>
            <div className="holoIntroImage" />
          </div>
          <article>
            <p>O Holographic Avatar combina apresentadores de IA, video avatar e exibicao holografica para criar experiencias presenciais de alto impacto.</p>
            <p>A solucao foi pensada para marcas que precisam explicar, vender, orientar ou encantar clientes sem depender de uma equipe presencial em todos os pontos.</p>
            <p>Voce pode usar um avatar criado pela POPIPLUG, adaptar roteiros, trocar idioma e preparar apresentacoes para displays holograficos, totens e ambientes imersivos.</p>
          </article>
        </section>

        <section className="holoSection holoProducts">
          <h2>Dois tamanhos, infinitas possibilidades</h2>
          <article>
            <div className="holoDevice tall"><span /></div>
            <div>
              <h3>Modelo HoloBurst de 86&quot;</h3>
              <p>Presenca de grande formato para eventos, recepcao, palcos, varejo e experiencias premium.</p>
              <ul>
                <li>Exibicao em tamanho humano</li>
                <li>Audio, video e roteiro personalizados</li>
                <li>Ideal para demonstracoes e apresentacoes</li>
              </ul>
              <Link href="/contact-sales">Consultar</Link>
            </div>
          </article>
          <article>
            <div className="holoDevice compact"><span /></div>
            <div>
              <h3>Modelo HoloBurst 43&quot;</h3>
              <p>Formato compacto para balcões, stands, salas, lojas e pontos de atendimento.</p>
              <ul>
                <li>Instalacao simples</li>
                <li>Otimo para campanhas e guias virtuais</li>
                <li>Conteudo atualizado pela plataforma</li>
              </ul>
              <Link href="/contact-sales">Consultar</Link>
            </div>
          </article>
        </section>

        <section className="holoSection holoUseCases">
          <h2>Casos de uso</h2>
          <div>
            {useCases.map(([title, copy, tone]) => (
              <article key={title}>
                <div className={`holoUseImage ${tone}`} />
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="holoSection holoCaseStudies">
          <div className="sectionHeaderRow">
            <h2>Estudos de caso</h2>
            <span>‹ ›</span>
          </div>
          <div>
            {[1, 2, 3].map((item) => (
              <article key={item}>
                <div />
                <h3>Experiencias holograficas para marcas e eventos.</h3>
                <p>Projetos com avatares de IA para interacao, apresentacao, educacao e vendas.</p>
              </article>
            ))}
          </div>
        </section>

        <section className="holoSection holoFaq">
          <h2>FAQ</h2>
          <div>
            {faqs.map((faq) => (
              <button type="button" key={faq}>{faq}<span>+</span></button>
            ))}
          </div>
        </section>

        <footer className="holoFooter">
          <strong>POPIPLUG AI</strong>
          <div>
            <span>Ferramentas</span>
            <span>Modelos</span>
            <span>Recursos</span>
            <span>Companhia</span>
          </div>
        </footer>
      </main>
    </>
  );
}
