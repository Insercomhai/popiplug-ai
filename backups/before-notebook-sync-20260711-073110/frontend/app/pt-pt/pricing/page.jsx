import Link from 'next/link';
import SiteHeader from '../../../components/SiteHeader';

const plans = [
  { name: 'Free', price: '$0', subtitle: 'Para testar a plataforma', credits: 'Créditos básicos', highlight: false },
  { name: 'Pro', price: '$21', subtitle: 'Criadores e pequenas equipes', credits: 'Unlimited Mode incluído', highlight: true },
  { name: 'Max', price: '$41', subtitle: 'Produção intensa de conteúdo', credits: 'Mais velocidade e qualidade', highlight: false },
  { name: 'Business', price: '$174', subtitle: 'Times, marcas e agências', credits: 'Fluxos profissionais', highlight: false },
  { name: 'Enterprise', price: 'Vamos conversar', subtitle: 'Operação corporativa', credits: 'API, suporte e segurança', highlight: false },
];

const comparison = [
  ['Geral', 'Créditos mensais', '50', '2.000', '4.000', '12.000', 'Personalizado'],
  ['Geral', 'Unlimited Mode', '-', 'Incluído', 'Incluído', 'Incluído', 'Incluído'],
  ['Imagem', 'Geração de imagem', '720p', '1080p', '4K', '4K rápido', 'Customizado'],
  ['Imagem', 'Imagem para imagem', 'Básico', 'Pro', 'Pro Max', 'Equipe', 'Customizado'],
  ['Vídeo', 'Imagem para vídeo', '5s', '10s', '20s', 'Campanhas', 'Customizado'],
  ['Vídeo', 'Vídeo para vídeo', '-', '720p', '1080p', '4K', 'Customizado'],
  ['Avatar', 'Talking Avatar', '-', 'Sim', 'Sim', 'Sim', 'Customizado'],
  ['Avatar', 'Vídeo Avatar', '-', '720p', '1080p', '4K', 'Customizado'],
  ['Voz', 'Texto para voz', 'Básico', 'Pro', 'Pro Max', 'Business', 'Customizado'],
  ['Voz', 'Clone de voz', '-', 'Sim', 'Sim', 'Sim', 'Customizado'],
  ['Suporte', 'Suporte prioritário', '-', '-', 'Sim', 'Sim', 'Dedicado'],
  ['Suporte', 'Membros da equipe', '1', '2', '5', '20', 'Ilimitado'],
];

const groups = [...new Set(comparison.map((row) => row[0]))];

const creditUsage = [
  ['Streaming Avatar', [
    ['Credit cost (1080p)', '12 credits por 10s', '7 credits por 10s', 'Customizado'],
    ['Credit cost between 1080p and 4K', '24 credits por 10s', '22 credits por 10s', 'Customizado'],
    ['Instant and Stable Avatar models', 'All', 'All', 'All'],
    ['Max API concurrency', '3', '5', '10+']
  ]],
  ['Talking Avatar', [
    ['Public avatar credits', 'All', 'All', 'All'],
    ['1080p video', '5 credits por 10s', '2 credits por 10s', 'Customizado'],
    ['4K video', '10 credits por 10s', '10 credits por 10s', 'Customizado']
  ]],
  ['Video Translation', [
    ['Lip-sync translation', '1 credito por 5s', '1 credito por 5s', 'Customizado'],
    ['Speaker detection', 'Incluido', 'Incluido', 'Incluido'],
    ['Voice clone translation', 'Pro', 'Max', 'Customizado']
  ]],
  ['Face Swap', [
    ['Imagem', '4 credits por image', '4 credits por image', 'Customizado'],
    ['Video', '10 credits por 10s', '10 credits por 10s', 'Customizado'],
    ['Live streaming', '12 credits por 10s', '4 credits por 10s', 'Customizado'],
    ['Concurrent visitors', '5', '5', 'Customizado']
  ]],
  ['Image Generator', [
    ['Text to image', '8 credits por image', '8 credits por image', '8 credits por image'],
    ['Image to image', '8 credits por image', '8 credits por image', '8 credits por image'],
    ['Batch generation', 'Limitado', 'Sim', 'Customizado']
  ]],
  ['Video Avatar', [
    ['Create video', '10 credits por 10s', '8 credits por 10s', 'Customizado'],
    ['Avatar voice clone', '190 voices', '500 voices', 'Customizado'],
    ['Voice changer', '32 credits/min', '24 credits/min', 'Customizado']
  ]],
  ['Voice Generator', [
    ['Text to speech', '20 credits/1000 characters', '24 credits/1000 characters', 'Customizado'],
    ['Instant voice clone', '100 voices', '500 voices', 'Customizado'],
    ['Voice changer', '32 credits/min', '24 credits/min', 'Customizado']
  ]],
  ['Campaign de video', [
    ['Storyboard shots', '5', '9', 'Customizado'],
    ['Video length', '8s', '20s', 'Customizado'],
    ['Avatar support', 'Pro', 'Business', 'Customizado']
  ]]
];

export default function PricingPage() {
  return (
    <main className="pricingPage">
      <SiteHeader />
      <section className="pricingHero">
        <p className="eyebrow">POPIPLUG AI Pricing</p>
        <h1>Escolha o plano certo para impulsionar sua criatividade.</h1>
        <p>Ative o Unlimited Mode, gere mais vídeos, imagens, avatares e vozes com uma estrutura pronta para clientes, equipes e produção profissional.</p>
        <div className="pricingSwitch" aria-label="Periodo de pagamento">
          <button type="button">Anual</button>
          <button type="button">Mensal</button>
        </div>
      </section>

      <section className="planGrid" aria-label="Planos POPIPLUG AI">
        {plans.map((plan) => (
          <article className={plan.highlight ? 'featured' : ''} key={plan.name}>
            <div>
              <h2>{plan.name}</h2>
              {plan.highlight ? <span>Mais usado</span> : null}
            </div>
            <strong>{plan.price}</strong>
            <p>{plan.subtitle}</p>
            <small>{plan.credits}</small>
            <Link href="/pt-pt/signup">{plan.name === 'Enterprise' ? 'Falar com vendas' : 'Assinar agora'}</Link>
            <ul>
              <li>Ferramentas de vídeo IA</li>
              <li>Geração de imagens e avatares</li>
              <li>Biblioteca de resultados</li>
              <li>Uso comercial conforme o plano</li>
            </ul>
          </article>
        ))}
      </section>

      <section className="pricingAddonsBanner">
        <strong>Need additional credits, faster generation or higher concurrency?</strong>
        <a href="#addons">Explore add-ons</a>
      </section>

      <div className="creditUsageLink">
        <a href="#credits">How do different products consume credits?</a>
      </div>

      <section className="pricingCompare">
        <h2>Comparação completa</h2>
        <p>Veja rapidamente o que cada plano libera para produção de conteúdo, automação, voz, vídeo e recursos de equipe.</p>
        {groups.map((group) => (
          <div className="compareBlock" key={group}>
            <h3>{group}</h3>
            <div className="compareTable">
              <div className="compareHead">
                <span>Recurso</span>
                <span>Free</span>
                <span>Pro</span>
                <span>Max</span>
                <span>Business</span>
                <span>Enterprise</span>
              </div>
              {comparison.filter((row) => row[0] === group).map((row) => (
                <div className="compareRow" key={`${group}-${row[1]}`}>
                  {row.slice(1).map((cell) => <span key={cell}>{cell}</span>)}
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="creditConsumption" id="credit-consumption">
        <div className="sectionTitle">
          <h2>How do different products consume credits?</h2>
          <a href="#top">Voltar ao topo</a>
        </div>
        <p>Consumo estimado por ferramenta. Os valores Enterprise podem ser customizados conforme volume, API, concorrência e contrato.</p>
        {creditUsage.map(([title, rows]) => (
          <article className="creditProductBlock" key={title}>
            <h3>{title}</h3>
            <div className="creditTable">
              <div className="creditHead">
                <span>Feature</span>
                <span>Pro</span>
                <span>Business</span>
                <span>Enterprise</span>
              </div>
              {rows.map((row) => (
                <div className="creditRow" key={`${title}-${row[0]}`}>
                  {row.map((cell) => <span key={cell}>{cell}</span>)}
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>

      <section className="workspaceRules">
        <h2>Workspace Membership & Access Rules</h2>
        <p>Os planos pagos liberam gerenciamento de projetos, histórico de resultados, controle de equipe e permissões para operação profissional.</p>
        <div>
          <article><strong>Owner</strong><span>Acesso total ao workspace, billing e API.</span></article>
          <article><strong>Admin</strong><span>Gerencia membros, projetos e produção.</span></article>
          <article><strong>Editor</strong><span>Cria e edita conteúdos com IA.</span></article>
          <article><strong>Viewer</strong><span>Visualiza resultados e aprova entregas.</span></article>
        </div>
      </section>

      <footer className="pricingFooter">
        <strong>POPIPLUG AI</strong>
        <div>
          <span>Ferramentas</span><span>Modelos</span><span>Recursos</span><span>Companhia</span>
        </div>
      </footer>

      <section className="addonsOverlay" id="addons" aria-label="Explore add-ons">
        <div className="addonsDialog">
          <header>
            <div>
              <p className="eyebrow">POPIPLUG add-ons</p>
              <h2>Mais créditos, geração mais rápida e maior concorrência.</h2>
            </div>
            <a href="/pt-pt/pricing" aria-label="Fechar">×</a>
          </header>
          <div className="addonsGrid">
            <article><span>400 Credits</span><strong>$24</strong><button type="button">Purchase</button></article>
            <article><span>600 Credits</span><strong>$36</strong><button type="button">Purchase</button></article>
            <article><span>800 Credits</span><strong>$48</strong><button type="button">Purchase</button></article>
            <article><span>1000 Credits</span><strong>$57</strong><button type="button">Purchase</button></article>
            <article><span>1500 Credits</span><strong>$81</strong><button type="button">Purchase</button></article>
            <article><span>2000 Credits</span><strong>$102</strong><button type="button">Purchase</button></article>
          </div>
        </div>
      </section>

      <section className="creditsOverlay" id="credits" aria-label="Creditos">
        <div className="creditsDialog">
          <header>
            <h2>Créditos</h2>
            <a href="/pt-pt/pricing" aria-label="Fechar">×</a>
          </header>
          <div className="autoRecharge">
            <div>
              <strong>Auto recharge <span>Pro</span></strong>
              <p>Top up credits with personalized setting</p>
            </div>
            <button aria-label="Auto recharge" type="button"><i /></button>
          </div>
          <div className="creditsTabs">
            <button className="active" type="button">Credit usage ⓘ</button>
            <button type="button">Credit cost</button>
            <select defaultValue="7">
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
            </select>
          </div>
          <div className="creditsTable">
            <div className="creditsHead">
              <span>Date</span>
              <span>User</span>
              <span>Type</span>
              <span>Credits change</span>
            </div>
            <div className="creditsEmpty">
              <div />
              <strong>Não há aqui itens</strong>
            </div>
          </div>
          <footer>
            <a href="/pt-pt/pricing">Cancelar</a>
            <button type="button">⚡ atualização</button>
          </footer>
        </div>
      </section>
    </main>
  );
}
