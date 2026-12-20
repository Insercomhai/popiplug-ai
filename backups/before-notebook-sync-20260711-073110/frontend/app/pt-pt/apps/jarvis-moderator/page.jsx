import SiteHeader from '../../../../components/SiteHeader';

const heroCards = ['eye', 'food', 'portrait', 'violation', 'creator', 'boxing', 'sunset', 'stage', 'product', 'street'];

const advantages = [
  ['Automatize em escala completa', 'Modere imagens, vídeos, áudio e texto com regras consistentes para alto volume.'],
  ['Conhecimento de análise eficiente', 'Classifique riscos, categorias e padrões de conteúdo com visualização clara.'],
  ['Precisão elevada contra fraudes', 'Reduza falsos positivos e acelere revisões sensíveis com triagem inteligente.'],
  ['Personalização: Parceiro total', 'Configure políticas, fluxos e limites conforme a operação da sua empresa.']
];

const caseStudies = ['Docety', 'Eros Digital'];

const articles = [
  'Best AI Content Moderation Tools',
  'What is AI Content Moderation?',
  'Top 7 Video Marketing APIs',
  'Moderation for global platforms'
];

const faq = [
  'O que é o Jarvis Moderator?',
  'Que conteúdo ilegal pode ser identificado?',
  'Que empresas precisam de usar este serviço?'
];

export default function JarvisModeratorPage() {
  return (
    <>
      <SiteHeader />
      <main className="jarvisPage">
        <section className="jarvisHero">
          <h1>Jarvis Moderator</h1>
          <p>Automatize a moderação de conteúdo com uma camada moderna para imagem, vídeo, texto, áudio e anúncios com precisão confiável.</p>
          <div className="jarvisActions">
            <a href="/pt-pt/apps/jarvis-moderator/edit">Teste agora gratuitamente</a>
            <a href="/contact">Demonstração</a>
          </div>
          <div className="jarvisMosaic" aria-label="Conteúdos moderados">
            {heroCards.map((card, index) => <span className={`jarvisTile ${card}`} key={`${card}-${index}`} />)}
          </div>
          <nav className="jarvisAnchorNav">
            {['Vantagens do produto', 'Cenários de aplicação', 'Características', 'Guias de utilização', 'Estudos de caso'].map((item) => <a href="#vantagens" key={item}>{item}</a>)}
          </nav>
        </section>

        <section className="jarvisSection" id="vantagens">
          <h2>Vantagens do produto</h2>
          <div className="jarvisAdvantages">
            {advantages.map(([title, text]) => (
              <article key={title}>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
                <span>▣</span>
              </article>
            ))}
          </div>
        </section>

        <section className="jarvisScenario">
          <aside>
            <h2>Aplicação<br />Cenários</h2>
            <button type="button">Plataforma de educação online</button>
            <button type="button">Plataforma social</button>
            <button className="active" type="button">E-commerce</button>
          </aside>
          <article>
            <div className="jarvisDashboardMock">
              <span className="warningTag">AI +18</span>
              <span className="safeTag">Safe</span>
              <span className="reviewTag">Review</span>
            </div>
            <div className="scenarioColumns">
              <div><h3>Detecção</h3><p>Identifique conteúdo sensível automaticamente antes da publicação.</p></div>
              <div><h3>Gestão</h3><p>Acompanhe regras, categorias e revisões em uma única interface.</p></div>
              <div><h3>Finalização</h3><p>Automatize decisões e encaminhe casos críticos para revisão humana.</p></div>
            </div>
          </article>
        </section>

        <section className="jarvisFeatures">
          <h2>Característica</h2>
          <p>A API do moderador Jarvis ajuda empresas a proteger comunidades, marcas e operações com análise multimodal.</p>
          <div>
            {['Identificação multi-formato', 'Precisão de risco contextualizada', 'Plataforma avançada e confiável'].map((item) => (
              <article key={item}><h3>{item}</h3><p>Fluxo pronto para integrar em produtos, painéis internos e pipelines de conteúdo.</p></article>
            ))}
          </div>
        </section>

        <section className="jarvisSection">
          <h2>Guias de utilização</h2>
          <div className="jarvisGuides">
            <a href="/docs">▣ Documentos Técnicos <span>Integração para programadores</span></a>
            <a href="/api">☷ Development Tools <span>APIs úteis para moderação e revisão</span></a>
          </div>
        </section>

        <section className="jarvisCardsSection">
          <h2>Estudos de caso</h2>
          <div className="jarvisCaseGrid">
            {caseStudies.map((item) => <article key={item}><div /><h3>{item}</h3><p>Como equipes usam IA para escalar revisão de conteúdo sem perder controle.</p></article>)}
          </div>
        </section>

        <section className="jarvisCardsSection wide">
          <h2>Artigos relacionados</h2>
          <div className="jarvisArticleGrid">
            {articles.map((item) => <article key={item}><div /><h3>{item}</h3><p>Insights práticos sobre segurança, moderação e APIs de IA.</p></article>)}
          </div>
        </section>

        <section className="jarvisNews">
          <h2>Nas notícias</h2>
          <div>
            {['Forbes', 'TIME', 'TechCrunch', 'G2'].map((item) => <article key={item}><strong>{item}</strong><p>Poderá o vídeo ao vivo com IA tornar-se o próximo Zoom?</p></article>)}
          </div>
        </section>

        <section className="jarvisFaq">
          <h2>Perguntas frequentes</h2>
          <div>{faq.map((item) => <button type="button" key={item}>{item}<span>+</span></button>)}</div>
        </section>

        <footer className="jarvisFooter">
          <strong>POPIPLUG<span> AI</span></strong>
          <div>
            <p>Ferramentas</p>
            <p>Modelos</p>
            <p>Recursos</p>
            <p>Companhia</p>
          </div>
        </footer>
      </main>
    </>
  );
}
