import Link from 'next/link';
import SiteHeader from '../../../components/SiteHeader';

const edgeFeatures = [
  ['Transmissao de Avatar', 'Gere e transmita avatares em tempo real para pontos de atendimento, eventos e portais internos.'],
  ['Traducao de video', 'Traduza conteudo audiovisual com baixa latencia para operacoes globais e equipes distribuidas.'],
  ['Troca de rosto', 'Execute experiencias visuais e campanhas personalizadas preservando privacidade e controle local.'],
  ['Gerador de video em direto', 'Transforme texto, guia ou prompt em video com processamento proximo do usuario final.']
];

const useCases = [
  ['Criacao de conteudo de marketing seguro para tarefas confidenciais', 'Produza campanhas, videos e assets mantendo dados sensiveis no ambiente controlado.', 'studio'],
  ['Crie em locais remotos ou com pouca rede', 'Use POPIPLUG Edge em filiais, feiras, operacoes industriais e locais com conexao limitada.', 'remote'],
  ['Gerar em prazos apertados', 'Reduza tempo de resposta usando modelos otimizados para execucao local e inferencia proxima.', 'factory']
];

const faqs = [
  'Quais os dispositivos compativeis?',
  'Necessita de ligacao a internet para executar os modelos Akool Edge?',
  'Qual e a diferenca entre os modelos cloud e Popiplug Edge?'
];

export default function AkoolEdgePage() {
  return (
    <>
      <SiteHeader />
      <main className="edgePage">
        <section className="edgeHero">
          <p className="eyebrow">POPIPLUG EDGE</p>
          <h1>Crie instantaneamente, em seguranca, em qualquer lugar do dispositivo</h1>
          <p>Gere conteudo profissional mantendo dados e fluxos sensiveis perto do seu ambiente operacional.</p>
          <div className="edgeHeroActions">
            <Link href="/contact-sales">Reservar uma demo</Link>
            <Link href="/pt-pt/apps/avatar-video/edit">Comecar agora</Link>
          </div>
          <div className="edgeHeroVisual">
            <span>On-D</span>
          </div>
        </section>

        <section className="edgeIntro edgeSection">
          <div>
            <h2>O que e o Popiplug Edge?</h2>
            <p>Popiplug Edge e uma camada para executar experiencias de IA com baixa latencia, mais controle e arquitetura pronta para dispositivos, filiais e ambientes privados.</p>
            <div className="edgeDevicePreview" />
          </div>
          <article>
            {edgeFeatures.map(([title, copy]) => (
              <div key={title}>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </article>
        </section>

        <section className="edgeSection edgePerformance">
          <h2>High-Performance On Device AI,<br />Optimized for AMD • Qualcomm • Arm</h2>
          <article>
            <div>
              <p>O Popiplug Edge foi pensado para workloads de video, avatar, traducao e criacao visual que precisam de resposta rapida e governanca operacional.</p>
              <ul>
                <li>Alta performance, baixa latencia</li>
                <li>Privacidade de nivel empresarial</li>
                <li>Integracao flexivel com workflows</li>
              </ul>
            </div>
            <div className="edgeChipVisual" />
          </article>
        </section>

        <section className="edgeSection edgeReasons">
          <h2>Porque Popiplug Edge?</h2>
          <div>
            <article><span>◇</span><h3>SOC2 Compliant Edge Processing</h3><p>Arquitetura preparada para ambientes com requisitos fortes de seguranca.</p></article>
            <article><span>◎</span><h3>Offline Neural Synthesys</h3><p>Fluxos de inferencia local para operacoes sensiveis ou com conectividade limitada.</p></article>
            <article><span>✧</span><h3>Edge-optimized Low-Latency Inference</h3><p>Experiencias em tempo real para avatar, video e conteudo interativo.</p></article>
          </div>
        </section>

        <section className="edgeSection edgeUseCases">
          <h2>Casos de uso</h2>
          <div>
            {useCases.map(([title, copy, tone], index) => (
              <article className={index % 2 ? 'reverse' : ''} key={title}>
                <div className={`edgeUseVisual ${tone}`} />
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="edgeSection edgeCaseStudies">
          <div className="sectionHeaderRow">
            <h2>Estudos de caso</h2>
            <span>‹ ›</span>
          </div>
          <div>
            {[1, 2, 3].map((item) => (
              <article key={item}>
                <div />
                <h3>Operacoes de IA com seguranca e baixa latencia.</h3>
                <p>Exemplos de aplicacao para empresas, criadores e equipes tecnicas.</p>
              </article>
            ))}
          </div>
        </section>

        <section className="edgeSection edgeFaq">
          <h2>FAQ</h2>
          <div>
            {faqs.map((faq) => (
              <button type="button" key={faq}>{faq}<span>+</span></button>
            ))}
          </div>
        </section>

        <footer className="edgeFooter">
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
