import Link from 'next/link';
import SiteHeader from '../../../components/SiteHeader';

const capabilities = [
  ['Live presence', 'Apareca em video ao vivo com avatar IA, identidade visual e controle de roteiro.'],
  ['Video meetings', 'Use em chamadas, aulas, webinars, vendas e comunicacao interna.'],
  ['Avatar library', 'Escolha apresentadores, estilos e cenas para diferentes tipos de publico.'],
  ['Brand control', 'Mantenha consistencia de imagem, fundo, voz e experiencia em todos os canais.']
];

const steps = [
  ['Upload Avatar Image', 'Envie ou escolha um avatar para iniciar a camera ao vivo.'],
  ['Selecione Configuracoes', 'Defina fundo, voz, script, enquadramento e qualidade.'],
  ['Use em qualquer plataforma', 'Conecte a saida virtual em chamadas, lives e softwares de video.']
];

const faqs = [
  'O que e Popiplug Live Camera?',
  'Posso usar em Zoom, Meet ou Teams?',
  'Preciso instalar software adicional?',
  'Posso usar meu proprio avatar?',
  'A camera funciona ao vivo?',
  'Quais idiomas sao suportados?'
];

export default function LiveCameraPage() {
  return (
    <>
      <SiteHeader />
      <main className="liveCameraPage">
        <section className="liveHero">
          <p className="eyebrow">POPIPLUG LIVE CAMERA</p>
          <h1>Redefinir a presenca do video de IA ao vivo</h1>
          <p>Transforme chamadas, lives e reunioes em experiencias com avatar IA, camera virtual e controle profissional.</p>
          <div className="liveHeroActions">
            <Link href="/contact-sales">Book a demo</Link>
            <Link href="/pt-pt/apps/avatar-video/edit">Comecar agora</Link>
            <Link href="/pt-pt/pricing">Try Unlimited Mode</Link>
          </div>
          <div className="liveCallMock">
            <div className="liveSpeaker woman" />
            <div className="liveSpeaker man" />
            <div className="callControls"><span /><span /><span /><span /><span /></div>
          </div>
          <div className="liveOffer">
            <strong>Unlimited Mode: 30% OFF</strong>
            <span>Camera IA, avatar, video e voz em uma plataforma.</span>
            <Link href="/pt-pt/pricing">Try Unlimited Mode</Link>
          </div>
          <div className="liveStudioMock">
            <span className="studioPanel left" />
            <span className="studioPresenter" />
            <span className="studioPanel right" />
          </div>
        </section>

        <section className="liveSection liveIntro">
          <h2>O que e a camera Popiplug Live</h2>
          <p>Popiplug Live Camera permite usar avatares de IA em ambientes ao vivo, criando uma presenca profissional para videochamadas, aulas, eventos, webinars e transmissao corporativa.</p>
          <div className="liveIntroVisual">
            <span className="liveUiPanel" />
            <span className="liveAvatarGrid" />
            <span className="liveAiBadge">AI</span>
          </div>
        </section>

        <section className="liveSection liveCapabilities">
          <h2>Capacidades da conta</h2>
          <div>
            {capabilities.map(([title, copy], index) => (
              <article key={title}>
                <span>{['✦', '◎', '▣', '✧'][index]}</span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="liveSection liveHow">
          <h2>Como funciona</h2>
          <div>
            {steps.map(([title, copy], index) => (
              <article key={title}>
                <div>
                  <span>Step {index + 1}</span>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
                <div className={`liveStepVisual step${index}`} />
              </article>
            ))}
          </div>
        </section>

        <section className="liveSection liveRequirements">
          <h2>System requirements</h2>
          <div>
            {['Windows 10+', 'MacOS 12+', 'Chrome/Edge', 'Camera virtual', 'Internet estavel'].map((item) => (
              <article key={item}>{item}</article>
            ))}
          </div>
        </section>

        <section className="liveSection liveFamily">
          <h2>Descubra a nossa familia de produtos</h2>
          <div>
            <article className="wide">
              <div className="familyVisual meeting" />
              <h3>Live Avatar</h3>
              <p>Crie presenca em tempo real com apresentadores IA para reunioes, atendimento e transmissao.</p>
            </article>
            <article>
              <div className="familyVisual voice" />
              <h3>Voice Lab</h3>
              <p>Gere, clone e modifique vozes para criar experiencias naturais.</p>
            </article>
            <article>
              <div className="familyVisual video" />
              <h3>Video Generator</h3>
              <p>Transforme texto, imagem e referencias em videos de alta qualidade.</p>
            </article>
          </div>
        </section>

        <section className="liveSection liveScenarios">
          <h2>Cenarios de utilizacao do software</h2>
          <div>
            {['Marketing em video', 'Treinamento e onboarding', 'Venda remota', 'Eventos ao vivo'].map((title, index) => (
              <article key={title}>
                <div className={`scenarioVisual scenario${index}`} />
                <div>
                  <h3>{title}</h3>
                  <p>Use avatares e camera virtual para criar comunicacao clara, escalavel e visualmente consistente.</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="liveSection liveFaq">
          <h2>Perguntas frequentes</h2>
          <div>
            {faqs.map((faq) => <button type="button" key={faq}>{faq}<span>+</span></button>)}
          </div>
        </section>

        <footer className="liveFooter">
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
