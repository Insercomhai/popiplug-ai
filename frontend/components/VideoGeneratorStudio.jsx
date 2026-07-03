'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

const modes = [
  {
    id: 'image-to-video',
    label: 'Image to Video',
    title: 'Transforme a grande imaginacao em criacao.',
    subtitle: 'Transforme sua imagem e descricao precisa em video com movimento cinematografico.',
    prompt: 'Animate this image with smooth camera movement and subtle object motion.',
    uploadLabel: 'Start frame',
    uploadNote: 'Adicione uma imagem para iniciar a geracao.',
    modelBadge: 'Seedance 2.0 & Grok',
    model: 'Popiplug Basic',
    cost: 8,
    steps: ['Selecione um modelo e gere efeitos.', 'Adicionar imagem', 'Obtenha o video'],
    demos: ['Creative toys', 'Robot garden', 'Dino studio', 'Cherry glass'],
    leftThumbs: ['Change Scene', 'Various Magic', 'Portrait AI', 'Change Back']
  },
  {
    id: 'text-to-video',
    label: 'Text to Video',
    title: 'Create videos from text.',
    subtitle: 'Transforme seu texto em cenas de video de alta qualidade com modelos avancados.',
    prompt: 'A beautiful woman is applying lipstick while holding a makeup mirror in a cinematic studio light.',
    uploadLabel: 'Text prompt',
    uploadNote: 'Escreva a cena que deseja gerar.',
    modelBadge: 'Wan 2.7 & Kling',
    model: 'Wan 2.6 Pro',
    cost: 4,
    steps: ['Enter Prompt', 'Select Model', 'View Result'],
    demos: ['City camera', 'Dream dancer', 'Magic mirror', 'Studio portrait'],
    leftThumbs: ['Dubai Neon', 'Nature Shot', 'Magic Ads', 'Light Scene']
  },
  {
    id: 'video-to-video',
    label: 'Video to Video',
    title: 'Video to Video',
    subtitle: 'Reimagine qualquer video com novo estilo, cor, ritmo e movimento.',
    prompt: 'Transform this video into a cinematic commercial with smooth motion and refined colors.',
    uploadLabel: 'Add video',
    uploadNote: 'Up to 120s e 1024MB.',
    modelBadge: 'Akool Pro',
    model: 'Akool',
    cost: 1,
    steps: ['Upload Video', 'Enter Prompt', 'Select Model'],
    demos: ['Film noir', 'Robot motion', 'Flower room', 'Cat studio'],
    leftThumbs: ['General', 'General', 'Motion', 'Style']
  },
  {
    id: 'talking-photo',
    label: 'Talking Photo',
    title: 'Transforme a grande imaginacao em criacao.',
    subtitle: 'Faca qualquer fotografia falar com roteiro, voz e animacao facial natural.',
    prompt: 'Hello there, I am happy to join the conference to introduce our latest product.',
    uploadLabel: 'Avatar image',
    uploadNote: 'Carregue uma foto frontal para animar.',
    modelBadge: 'Talking Photo',
    model: 'English-Aria',
    cost: 10,
    steps: ['Upload Avatar Image', 'Input Script & Select Voice', 'Gerar video'],
    demos: ['Presenter', 'Teacher', 'Doctor', 'Executive'],
    leftThumbs: ['Start frame', 'Voice', 'Script', 'Avatar']
  }
];

const communityCards = [
  ['Luxury apartment', 'Wan 2.6', 'vg1'], ['Handbag story', 'Kling 2.6', 'vg2'], ['Cat kitchen', 'Popiplug', 'vg3'],
  ['Birthday studio', 'Seedance', 'vg4'], ['Fitness creator', 'Veo', 'vg5'], ['Orange splash', 'Wan', 'vg6'],
  ['Cartoon friends', 'Popiplug', 'vg7'], ['Street shop', 'Kling', 'vg8'], ['Surf campaign', 'Veo', 'vg9'],
  ['Night market', 'Seedance', 'vg10'], ['Magic forge', 'Wan', 'vg11'], ['Rain walk', 'Kling', 'vg12'],
  ['Anime calendar', 'MiniMax', 'vg13'], ['Business avatar', 'Popiplug', 'vg14'], ['Smart city', 'Sora', 'vg15'],
  ['Forest dragon', 'Wan', 'vg16'], ['Museum bird', 'Veo', 'vg17'], ['Pink race', 'Seedance', 'vg18'],
  ['Green valley', 'Kling', 'vg19'], ['Royal portrait', 'MiniMax', 'vg20'], ['Ocean office', 'Popiplug', 'vg21']
];

function ArtCard({ name, tone, tall, children }) {
  return (
    <article className={`vgArtCard ${tone} ${tall ? 'tall' : ''}`}>
      <div className="vgArtShape"><span /><i /></div>
      <div className="vgArtOverlay">
        <strong>{name}</strong>
        {children}
      </div>
    </article>
  );
}

function ModeTab({ mode, active, onClick }) {
  return (
    <button type="button" className={active ? 'active' : ''} onClick={onClick}>
      <span aria-hidden="true">▣</span>{mode.label}
    </button>
  );
}

export default function VideoGeneratorStudio({ initialMode = 'image-to-video' }) {
  const [activeId, setActiveId] = useState(initialMode);
  const active = useMemo(() => modes.find((mode) => mode.id === activeId) || modes[0], [activeId]);

  return (
    <main className="videoGeneratorShell">
      <header className="vgTopbar">
        <Link href="/" className="vgMiniLogo" aria-label="POPIPLUG AI">⌘</Link>
        <button className="vgToolSelect" type="button">{active.label}⌄</button>
        <div className="vgTopSpacer" />
        <Link href="/contact-sales">Entre em contacto com Vendas</Link>
        <Link className="vgUpgrade" href="/pt-pt/pricing">⚡ atualizacao <b>30% OFF & Unlimited Mode</b></Link>
        <Link className="vgLibrary" href="/app/library">▣ Biblioteca de Resultados</Link>
        <button type="button" className="vgCircle">?</button>
        <button type="button" className="vgAvatar">●</button>
      </header>

      <section className="vgTitleRow">
        <h1><span>▣</span> Video Generator</h1>
        <nav className="vgModeTabs" aria-label="Video Generator modes">
          {modes.map((mode) => (
            <ModeTab key={mode.id} mode={mode} active={mode.id === active.id} onClick={() => setActiveId(mode.id)} />
          ))}
        </nav>
        <div className="vgHelpLinks">
          <button type="button">Tutorial Videos ▣</button>
          <button type="button">Feedback ◉</button>
          <button type="button">Saber mais ↗</button>
        </div>
      </section>

      <section className="vgWorkspace">
        <aside className="vgControlPanel">
          <div className="vgEffectStrip">
            <button type="button">Escolha os efeitos</button>
            <div>
              {active.leftThumbs.map((thumb, index) => <span key={thumb + index}>{thumb}</span>)}
              <span>Mais</span>
            </div>
          </div>

          <label className="vgModelLabel">Modelo <em>{active.modelBadge}</em></label>
          <button className="vgModelChoice" type="button"><b>✥</b><strong>{active.model}</strong><span>Choose model ›</span></button>
          <p className="vgMuted">Effects and parameters may change when switching models.</p>

          <div className="vgPromptBox">
            <button type="button" className="vgUploadBtn">＋<span>{active.uploadLabel}</span></button>
            <textarea defaultValue={active.prompt} aria-label="Prompt" />
            <div className="vgPromptFooter"><button type="button">AI Prompt</button><small>72 / 15000</small></div>
          </div>

          <div className="vgMiniControls">
            <div className="vgCurve"><span /><span /><span /><span /></div>
            <button type="button">Speed Ramp<br /><b>Auto</b></button>
            {['Cam. Movement', 'Shot Type', 'Expression', 'Atmosphere', 'Light', 'Effect Enhance'].map((label) => (
              <button type="button" key={label}><small>{label}⌄</small><b>Nenhum</b></button>
            ))}
          </div>

          <div className="vgUnlimited">Unlimited Mode <i>Pro</i><span /></div>
          <div className="vgBottomSelects"><button>Audio: On⌄</button><button>1 Video⌄</button><button>5s⌄</button><button>4k⌄</button></div>
          <button type="button" className="vgGenerate">Gerar <span>{active.cost} ◎</span></button>
        </aside>

        <section className="vgMainPanel">
          <div className="vgMainCopy">
            <h2>{active.title}</h2>
            <p>{active.subtitle}</p>
          </div>
          <div className="vgSteps">
            {active.steps.map((step, index) => (
              <article className={`vgStep step${index + 1}`} key={step}>
                <div className="vgStepVisual"><span /><b /></div>
                <div><i>{index + 1}</i><strong>{step}</strong><small>{index === 0 ? active.uploadNote : 'Clique para continuar o fluxo de criacao.'}</small></div>
              </article>
            ))}
          </div>
          <p className="vgDemoTitle">ou experimente a demonstracao</p>
          <div className="vgDemoGrid">
            {active.demos.map((demo, index) => <ArtCard key={demo} name={demo} tone={`demo${index + 1}`} />)}
          </div>
        </section>
      </section>

      <section className="vgCommunity">
        <div className="vgCommunityHeader">
          <h2>{active.label} Community</h2>
          <button type="button">☷</button>
        </div>
        <div className="vgCategoryPills">
          {['All', 'Product Ads', 'Characters', 'Art', 'Cinematic', 'Surreal'].map((pill, index) => <button className={index === 0 ? 'active' : ''} type="button" key={pill}>{pill}</button>)}
        </div>
        <div className="vgMasonry">
          {communityCards.map(([name, model, tone], index) => (
            <ArtCard key={name} name={name} tone={tone} tall={index % 5 === 1 || index % 7 === 0}>
              <small>{model}</small>
              <button type="button">Criar</button>
            </ArtCard>
          ))}
        </div>
      </section>
    </main>
  );
}
