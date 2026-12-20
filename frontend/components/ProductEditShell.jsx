'use client';

import { useEffect, useState } from 'react';
import SiteHeader from './SiteHeader';
import UploadBox from './UploadBox';
import ServiceLanding from './ServiceLanding';
import { findProduct } from '../lib/products';

/* Slugs que antes caiam no formulario generico ("pagina dura") e que agora
   recebem uma landing propria com video de fundo e paleta de cores.
   O JSX generico la em baixo continua intacto e continua a ser usado
   por qualquer slug desconhecido que chegue pelo catch-all. */
const landingSlugs = new Set([
  'effects',
  'character-swap',
  'ppt-pdf-to-video',
  'reference-to-video',
  'popiplug-production',
  'video-enhancer',
  'image-face-swap',
  'image-to-image',
  'background-change',
  'jarvis-moderator',
  'product-background',
  'image-upscaler',
  'object-remover',
  'ai-headshot',
  'brand-kit-generator',
  'voice-clone',
  'subtitle-generator',
  'social-clips',
  'campaign-studio'
]);

const modeTabs = ['Image to Video', 'Text to Video', 'Video to Video', 'Talking Photo'];

const modelOptions = ['Popiplug Basic', 'Seedance 2.0 & Grok', 'Wan 2.6 Pro', 'Kling v2.5 Turbo Pro'];

const tuningOptions = [
  ['Cam. Movement', 'Nenhum'],
  ['Shot Type', 'Nenhum'],
  ['Expression', 'Nenhum'],
  ['Atmosphere', 'Nenhum'],
  ['Light', 'None'],
  ['Effect Enhance', 'Nenhum']
];

const communityCards = [
  ['Forest guardian', 'Wan 2.6', 'tall forest'],
  ['City chase', 'Kling 2.6', 'city action'],
  ['Dream portal', 'Seedance 1.5', 'cosmic'],
  ['Solar burst', 'Sora 2', 'sun splash'],
  ['Cyber friends', 'MiniMax', 'neon club'],
  ['Moon rider', 'Veo 3.1', 'desert'],
  ['Anime duo', 'Popiplug', 'anime'],
  ['Golden stage', 'Wan 2.6', 'theater'],
  ['Comic blast', 'Seedance', 'comic'],
  ['Neon train', 'Kling', 'rainbow'],
  ['Ancient tower', 'Sora', 'temple'],
  ['Crystal logo', 'Popiplug', 'letter'],
  ['Fashion walk', 'Veo', 'runway'],
  ['Cartoon pets', 'Wan', 'cartoon'],
  ['Fire dancer', 'Seedance', 'fire'],
  ['Water world', 'Kling', 'ocean'],
  ['Pink energy', 'Sora', 'pink'],
  ['Winter road', 'MiniMax', 'snow'],
  ['Portrait story', 'Popiplug', 'portrait'],
  ['Castle market', 'Veo', 'village'],
  ['Wedding glow', 'Wan', 'wedding'],
  ['Flower power', 'Seedance', 'flowers'],
  ['Mystery face', 'Kling', 'cinema'],
  ['Old street', 'Sora', 'street']
];

const talkingAvatarCards = [
  ['Rahul Gait', 'Studio host', 'host'],
  ['General briefing', 'Business', 'general'],
  ['Kitchen presenter', 'Service', 'kitchen'],
  ['Portrait update', 'Marketing', 'portrait'],
  ['Creator selfie', 'Popular', 'selfie'],
  ['Podcast guest', 'Education', 'podcast'],
  ['Car showroom', 'Sales', 'showroom'],
  ['Red carpet', 'Fashion', 'fashion'],
  ['Private jet', 'Finance', 'jet'],
  ['Ocean message', 'Travel', 'ocean'],
  ['Radio anime', 'Marketing', 'anime-radio'],
  ['Yacht speech', 'Travel', 'yacht'],
  ['Library expert', 'Education', 'library'],
  ['Future robot', 'Construction', 'robot'],
  ['Sports promo', 'Popular', 'sports'],
  ['Studio avatar', 'Business', 'studio'],
  ['Hotel advisor', 'Service', 'hotel'],
  ['Lava news', 'News', 'lava'],
  ['Beach toast', 'Travel', 'beach']
];

const talkingPhotoCards = [
  ['Festival greeting', 'History', 'festival'],
  ['Office welcome', 'Business', 'office'],
  ['Street interview', 'Film', 'street'],
  ['Studio driver', 'Artwork', 'driver'],
  ['Dinner story', 'Fun', 'dinner'],
  ['Medical briefing', 'Service', 'doctor'],
  ['Fashion promo', 'Marketing', 'fashion-photo'],
  ['Sunset cart', 'Fun', 'cart'],
  ['Closed doors', 'Film', 'book'],
  ['Cinema cowboy', 'Artwork', 'cowboy'],
  ['Reporter desk', 'Business', 'reporter'],
  ['Food ad', 'Marketing', 'food'],
  ['Award speech', 'Film', 'award'],
  ['Classic portrait', 'History', 'classic'],
  ['Beach intro', 'Fun', 'beach'],
  ['Stage ritual', 'History', 'stage'],
  ['Candle scene', 'Film', 'candle'],
  ['Carnival mask', 'Artwork', 'mask'],
  ['Sea dragon', 'Artwork', 'wave'],
  ['Purple singer', 'Fun', 'purple']
];

const streamingAvatarCases = [
  ['Flight Attendant', 'Welcome aboard', 'flight', 'Chat with Ava in uniform'],
  ['Nurse', 'Simulate a conversation with a nurse in a hospital.', 'nurse', 'Chat with Emma in scrubs'],
  ['History guide', 'Any questions about history?', 'history', 'Chat with Leo at museum'],
  ['News Anchor', "What's happening now?", 'news', 'Chat with Mike in studio'],
  ['Representante de vendas da POPIPLUG com Mike', 'Pergunte ao representante sobre todas as caracteristicas do produto', 'sales', 'Chat with Mike in casual'],
  ['Meteorologista', 'Verifique a previsao do tempo para a sua localizacao', 'weather', 'Chat with Lisa in suit'],
  ['Conselheiro Matrimonial', 'Posso ajuda-lo com os problemas e desafios que esta a enfrentar.', 'counselor', 'Chat with Alexandra in suits'],
  ['Corporate Lawyer', 'I can provide legal advice and services for your company', 'lawyer', 'Chat with Daniel in office'],
  ['Entrevistador de gestor de produto', 'Pratique a sua entrevista comigo', 'interview', 'Chat with Andre in campus'],
  ['AI Companion with Joy', 'Talk to me, feel better', 'companion', 'Chat with Joy outdoors'],
  ['Psychiatrist', 'I hope to help you rebuild your mental health.', 'psychiatrist', 'Chat with Sophia calmly'],
  ['Coach de Programacao', 'Quer aprender programacao?', 'code', 'Chat with Ryan about code'],
  ['Personal Nutritionist with Lisa', 'AMA about nutrition and health tips', 'nutrition', 'Chat with Lisa in kitchen'],
  ['Fitness Trainer', 'What health goals are you aiming to achieve?', 'fitness', 'Chat with Bruno at gym'],
  ['Parenting Expert', 'Parenting is challenging.', 'parenting', 'Chat with Alexandra at home'],
  ['Real Estate Agent (for Buyers)', 'Is it a good time to buy?', 'estate', 'Chat with Daniel in listing']
];

const avatarFilterGroups = [
  ['All', ''],
  ['Type', '2'],
  ['Gender', '2'],
  ['Capability', '2'],
  ['Age', '4'],
  ['Occupation', '28'],
  ['Race', '6'],
  ['Scene', '3']
];

function GeneratorTopbar({ serviceLabel }) {
  return (
    <div className="generatorTopbar">
      <button className="squareIcon" type="button">⌘</button>
      <button className="serviceSelect" type="button">{serviceLabel} <span>⌄</span></button>
      <div className="topbarSpacer" />
      <a href="/contact">Entre em contacto com Vendas</a>
      <button className="upgradePill" type="button">⚡ atualização <strong>30% OFF & Unlimited Mode</strong></button>
      <button className="resultLibrary" type="button">▣ Biblioteca de Resultados</button>
      <button className="circleIcon" type="button">?</button>
      <button className="avatarButton" type="button">●</button>
    </div>
  );
}

function ImageToVideoEditor() {
  return (
    <>
      <SiteHeader />
      <main className="generatorPage">
        <GeneratorTopbar serviceLabel="Imagem para vídeo" />

        <section className="generatorHeader">
          <div className="generatorTitle">
            <span className="titleIcon">▣</span>
            <h1>Video Generator</h1>
          </div>
          <nav className="generatorTabs" aria-label="Video generator modes">
            {modeTabs.map((tab, index) => (
              <a className={index === 0 ? 'active' : ''} href="#" key={tab}>▧ {tab}</a>
            ))}
          </nav>
          <div className="generatorHelp">
            <button type="button">Tutorial Videos ▣</button>
            <button type="button">Feedback ⓘ</button>
            <button type="button">Saber mais ↗</button>
          </div>
        </section>

        <section className="generatorWorkspace">
          <aside className="generatorControls">
            <div className="effectPreview">
              <button className="effectButton" type="button">✎ Escolha os efeitos</button>
              <div className="effectThumbs">
                <span>Change Clo...</span>
                <span>Various Mag...</span>
                <span>Portrait Ani...</span>
                <span>Change Bac...</span>
                <span>•••</span>
              </div>
            </div>

            <div className="fieldStack">
              <div className="fieldTitle">
                <span>Modelo</span>
                <strong>Seedance 2.0 & Grok</strong>
              </div>
              <button className="modelPicker" type="button">
                <span className="modelBadge">✾</span>
                <span>Popiplug Basic</span>
                <small>Choose model</small>
                <i>›</i>
              </button>
              <p className="mutedNote">Effects and parameters may change when switching models.</p>
            </div>

            <label className="promptBox">
              <span className="startFrame">＋<small>Start frame</small></span>
              <textarea defaultValue="Animate this image with smooth camera movement and subtle object motion." />
              <div className="promptFooter">
                <button type="button">✿ AI Prompt</button>
                <button type="button">⊘</button>
                <small>72 / 15000</small>
              </div>
            </label>

            <div className="motionBox">
              <div className="motionLine"><span></span><span></span><span></span><span></span><span></span></div>
              <button type="button">Speed Ramp <strong>Auto</strong></button>
            </div>

            <div className="optionGrid">
              {tuningOptions.map(([label, value]) => (
                <button type="button" key={label}>
                  <span>▣</span>
                  <small>{label}⌄</small>
                  <strong>{value}</strong>
                </button>
              ))}
            </div>

            <div className="unlimitedRow">
              <span>Unlimited Mode ⓘ <strong>Pro</strong></span>
              <button aria-label="Unlimited Mode" type="button"><i /></button>
            </div>

            <div className="generationMeta">
              <button type="button">↯ Audio: On⌄</button>
              <button type="button">✾ 1 Video⌄</button>
              <button type="button">◷ 5s⌄</button>
              <button type="button">⛶ 4k⌄</button>
            </div>

            <button className="generateButton" type="button">Gerar <span>8 ◎</span></button>
          </aside>

          <section className="generatorCanvas">
            <div className="canvasIntro">
              <h2>Transforme a grande imaginação em criação.</h2>
              <p>Transforme a sua imagem e descrição precisa da sua imaginação em realidade — em apenas 3 passos simples.</p>
            </div>
            <div className="stepsGrid">
              <article>
                <div className="modelList">
                  {modelOptions.map((model, index) => (
                    <div className={index === 2 ? 'selected' : ''} key={model}>
                      <span>{model}</span>
                      <small>{index === 2 ? 'Pro  Hot' : 'Subtitle Long Text'}</small>
                      <i>›</i>
                    </div>
                  ))}
                </div>
                <b><span>1</span> Selecione um modelo e gere efeitos.</b>
                <p>A Popiplug estabelece parcerias com os principais fornecedores de modelos do mundo.</p>
              </article>
              <article className="photoStep one">
                <b><span>2</span> Adicionar imagem</b>
                <p>Faça o upload ou gere uma imagem para iniciar a sua geração.</p>
              </article>
              <article className="photoStep two">
                <b><span>3</span> Obtenha o vídeo</b>
                <p>Clique em gerar para criar o seu vídeo final.</p>
              </article>
            </div>
            <h3>ou experimente a demonstração</h3>
            <div className="demoStrip">
              <button className="demoLego" type="button" />
              <button className="demoRobot" type="button" />
              <button className="demoDino" type="button" />
              <button className="demoGlass" type="button" />
            </div>
          </section>
        </section>

        <section className="communitySection">
          <h2>Image to Video Community</h2>
          <div>
            {['All', 'Product Ads', 'Characters', 'Art', 'Cinematic', 'Surreal'].map((tag) => (
              <button className={tag === 'All' ? 'active' : ''} type="button" key={tag}>{tag}</button>
            ))}
          </div>
          <div className="communityMasonry">
            {communityCards.map(([title, model, tone], index) => (
              <article className={`communityCard cardTone${index % 8}`} key={`${title}-${index}`}>
                <div className={`communityArt ${tone.replace(' ', '-')}`} />
                <strong>{title}</strong>
                <small>{model}</small>
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

function VideoTranslationEditor() {
  return (
    <>
      <SiteHeader />
      <main className="generatorPage translationPage">
        <GeneratorTopbar serviceLabel="Tradução de vídeo" />

        <section className="translationHeader">
          <div className="generatorTitle">
            <span className="titleIcon">▣</span>
            <h1>Video Translation</h1>
          </div>
          <div className="generatorHelp">
            <button type="button">Tutorial Videos ▣</button>
            <button type="button">Feedback ⓘ</button>
            <button type="button">Saber mais ↗</button>
          </div>
        </section>

        <section className="translationPanel">
          <div className="translationActions">
            <button className="translationPrimary" type="button">1. Carregar vídeo</button>
            <button type="button">▣ AI Background <strong>Pro</strong></button>
          </div>

          <p>Faça upload do seu vídeo para traduzi-lo com IA e lip-sync realista.</p>

          <div className="translationUpload">
            <span>＋</span>
            <strong>Solte o vídeo aqui ou clique para carregar</strong>
            <small>MP4, MOV ou WEBM até 500 MB</small>
            <button type="button">✓</button>
          </div>

          <div className="languageRow">
            <label>
              Idioma original
              <select defaultValue="Auto Detect">
                <option>Auto Detect</option>
                <option>Português</option>
                <option>Inglês</option>
                <option>Espanhol</option>
              </select>
            </label>
            <label>
              Traduzir para
              <select defaultValue="Português">
                <option>Português</option>
                <option>Inglês</option>
                <option>Francês</option>
                <option>Espanhol</option>
              </select>
            </label>
          </div>

          <div className="translationSamples">
            <strong>Exemplo de vídeo</strong>
            <div>
              <button className="sampleCity" type="button" />
              <button className="sampleBridge" type="button" />
              <button className="sampleOcean" type="button" />
              <button className="sampleMore" type="button">Ver tudo ›</button>
            </div>
          </div>
        </section>

        <section className="communitySection translationCommunity">
          <h2>Video Translation Community</h2>
          <button className="communityMenu" type="button">☷</button>
        </section>
      </main>
    </>
  );
}

function TextToVideoEditor() {
  return (
    <>
      <SiteHeader />
      <main className="generatorPage textVideoPage">
        <GeneratorTopbar serviceLabel="Texto para vídeo" />

        <section className="generatorHeader textVideoHeader">
          <div className="generatorTitle">
            <span className="titleIcon">▣</span>
            <h1>Video Generator</h1>
          </div>
          <nav className="generatorTabs" aria-label="Video generator modes">
            {modeTabs.map((tab, index) => (
              <a className={index === 1 ? 'active' : ''} href="#" key={tab}>▧ {tab}</a>
            ))}
          </nav>
          <div className="generatorHelp">
            <button type="button">Favorites ▾</button>
            <button type="button">Saber mais ↗</button>
          </div>
        </section>

        <section className="generatorWorkspace textVideoWorkspace">
          <aside className="generatorControls textPromptControls">
            <div className="effectPreview textEffectPreview">
              <button className="effectButton" type="button">✎ Escolha os efeitos</button>
              <div className="effectThumbs">
                <span />
                <span />
                <span />
                <span />
                <span>•••</span>
              </div>
            </div>

            <div className="fieldStack">
              <div className="fieldTitle">
                <span>Modelo</span>
                <strong>Wan 2.6 & Grok</strong>
              </div>
              <button className="modelPicker" type="button">
                <span className="modelBadge">✾</span>
                <span>Popiplug Basic</span>
                <small>Choose model</small>
                <i>›</i>
              </button>
              <p className="mutedNote">Escolha o modelo antes de gerar cenas e movimentos.</p>
            </div>

            <label className="textPromptBox">
              <textarea defaultValue="A beautiful woman standing near a mirror, applying lipstick and preparing for a cinematic product shot. Warm studio light, elegant camera movement, realistic skin texture, commercial video style." />
              <div className="promptFooter">
                <button type="button">✿ AI Prompt</button>
                <button type="button">⊘</button>
                <small>444 / 1500</small>
              </div>
            </label>

            <div className="motionBox">
              <div className="motionLine"><span></span><span></span><span></span><span></span><span></span></div>
              <button type="button">Motion Mode <strong>Auto</strong></button>
            </div>

            <div className="optionGrid">
              {tuningOptions.map(([label, value]) => (
                <button type="button" key={label}>
                  <span>▣</span>
                  <small>{label}⌄</small>
                  <strong>{value}</strong>
                </button>
              ))}
            </div>

            <div className="unlimitedRow">
              <span>Unlimited Mode ⓘ <strong>Pro</strong></span>
              <button aria-label="Unlimited Mode" type="button"><i /></button>
            </div>

            <div className="generationMeta">
              <button type="button">↯ Audio: On⌄</button>
              <button type="button">✾ 1 Video⌄</button>
              <button type="button">◷ 5s⌄</button>
              <button type="button">⛶ 16:9⌄</button>
            </div>
            <button className="referenceSelect" type="button">☷ Reference</button>
            <button className="generateButton" type="button">Gerar <span>4 ◎</span></button>
          </aside>

          <section className="generatorCanvas textVideoCanvas">
            <div className="canvasIntro">
              <h2>Create videos from text.</h2>
              <p>Transforme as suas ideias escritas em vídeos cinematográficos com modelos de IA avançados.</p>
            </div>

            <div className="textStepsGrid">
              <article className="promptStepCard">
                <div className="promptPaper">A beautiful woman applying lipstick in a bright makeup studio...</div>
                <b><span>1</span> Enter Prompt</b>
              </article>
              <article className="selectModelCard">
                <div className="miniModelMenu">
                  <span>AI Models</span>
                  <strong>Wan</strong>
                  <small>Grok</small>
                  <small>Sora</small>
                  <small>Kling</small>
                </div>
                <b><span>2</span> Select Model</b>
              </article>
              <article className="photoStep textResultStep">
                <b><span>3</span> View Result</b>
              </article>
            </div>
          </section>
        </section>

        <section className="communitySection textVideoCommunity">
          <h2>Image to Video Community</h2>
          <button className="communityMenu" type="button">☷</button>
          <div>
            {['All', 'Product Ads', 'Characters', 'Art', 'Cinematic', 'Surreal'].map((tag) => (
              <button className={tag === 'All' ? 'active' : ''} type="button" key={tag}>{tag}</button>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

function VideoToVideoEditor() {
  return (
    <>
      <SiteHeader />
      <main className="generatorPage videoToVideoPage">
        <GeneratorTopbar serviceLabel="Video to Video" />

        <section className="generatorHeader">
          <div className="generatorTitle">
            <span className="titleIcon">▣</span>
            <h1>Video Generator</h1>
          </div>
          <nav className="generatorTabs" aria-label="Video generator modes">
            {modeTabs.map((tab, index) => (
              <a className={index === 2 ? 'active' : ''} href="#" key={tab}>▧ {tab}</a>
            ))}
          </nav>
          <div className="generatorHelp">
            <button type="button">Feedback ⓘ</button>
            <button type="button">Saber mais ↗</button>
          </div>
        </section>

        <section className="generatorWorkspace">
          <aside className="generatorControls videoPromptControls">
            <div className="effectPreview videoEffectPreview">
              <button className="effectButton" type="button">✎ Escolha os efeitos</button>
              <div className="effectThumbs videoEffectThumbs">
                <span>General</span>
                <span>General</span>
                <span>•••</span>
              </div>
            </div>

            <div className="fieldStack">
              <div className="fieldTitle">
                <span>Modelo</span>
              </div>
              <button className="modelPicker" type="button">
                <span className="modelBadge">✾</span>
                <span>Popiplug</span>
                <small>Choose model</small>
                <i>›</i>
              </button>
              <p className="mutedNote">Effects and parameters may change when switching models.</p>
            </div>

            <label className="videoUploadPrompt">
              <span>Up to 120s & 1024MB</span>
              <strong className="addVideoButton">＋<small>Add video</small></strong>
              <textarea defaultValue="Animate this video with smooth camera movement and subtle object motion." />
              <div className="promptFooter">
                <button type="button">✿ AI Prompt</button>
                <button type="button">⊘</button>
                <small>72 / 15000</small>
              </div>
            </label>

            <div className="motionBox">
              <div className="motionLine"><span></span><span></span><span></span><span></span><span></span></div>
              <button type="button">Speed Ramp <strong>Auto</strong></button>
            </div>

            <div className="optionGrid">
              {tuningOptions.map(([label, value]) => (
                <button type="button" key={label}>
                  <span>▣</span>
                  <small>{label}⌄</small>
                  <strong>{value}</strong>
                </button>
              ))}
            </div>

            <div className="generationMeta videoMeta">
              <button type="button">↯ Audio: On⌄</button>
              <button type="button">✾ 1 Video⌄</button>
              <button type="button">⛶ 480p⌄</button>
            </div>

            <button className="generateButton" type="button">Gerar <span>1 ◎</span></button>
          </aside>

          <section className="generatorCanvas videoToVideoCanvas">
            <div className="canvasIntro">
              <h2>Video to Video</h2>
              <p>Step-by-Step Instructional Guide</p>
            </div>
            <div className="videoStepsGrid">
              <article className="uploadVideoStep">
                <div className="uploadVideoArt" />
                <b><span>1</span> Upload Video</b>
              </article>
              <article className="promptStepCard videoPromptStep">
                <div className="promptPaper">A beautiful woman is applying lipstick while holding a makeup mirror.</div>
                <b><span>2</span> Enter Prompt</b>
              </article>
              <article className="selectModelCard videoModelStep">
                <div className="miniModelMenu">
                  <span>Seedance</span>
                  <strong>Popiplug</strong>
                  <small>MiniMax</small>
                  <small>Kling</small>
                  <small>Google Veo 3</small>
                </div>
                <b><span>3</span> Select Model</b>
              </article>
            </div>

            <h3>ou experimente a demonstração</h3>
            <div className="videoDemoStrip">
              <button className="demoActress" type="button" />
              <button className="demoHumanoid" type="button" />
              <button className="demoFlowers" type="button" />
              <button className="demoCats" type="button" />
            </div>
          </section>
        </section>

        <section className="communitySection textVideoCommunity">
          <h2>Image to Video Community</h2>
          <button className="communityMenu" type="button">☷</button>
          <div>
            {['All', 'Product Ads', 'Characters', 'Art', 'Cinematic', 'Surreal'].map((tag) => (
              <button className={tag === 'All' ? 'active' : ''} type="button" key={tag}>{tag}</button>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

function TalkingPhotoEditor() {
  const photoTags = ['All', 'History', 'Fun', 'Artwork', 'Nature', 'Heroics'];

  return (
    <>
      <SiteHeader />
      <main className="talkingPhotoPage">
        <GeneratorTopbar serviceLabel="Foto Falante" />

        <section className="talkingPhotoHeader">
          <div className="generatorTitle">
            <span className="titleIcon">▣</span>
            <h1>Talking Photo</h1>
          </div>
          <div className="generatorHelp">
            <button type="button">Tutorial Videos ▣</button>
            <button type="button">Feedback ⓘ</button>
            <button type="button">Saber mais ↗</button>
          </div>
        </section>

        <section className="talkingPhotoWorkspace">
          <aside className="talkingPhotoControls">
            <div className="scriptTabs photoTabs">
              <button className="active" type="button">Add script</button>
              <button type="button">Carregar áudio</button>
            </div>

            <label className="photoScriptBox">
              <textarea defaultValue="Welcome to the Popiplug generative AI content creation tool. Enter any text here to generate a voice file." />
              <small>768 / 15000</small>
              <button type="button">◎</button>
            </label>

            <div className="voiceRow photoVoiceRow">
              <button type="button">● Lively Lady</button>
              <button type="button">⌘ Generate Audio</button>
            </div>

            <label className="negativePrompt">
              Instrução
              <textarea placeholder="Opcional: Descreva a expressão, tom, movimento ou detalhe que deseja no resultado." />
              <small>0/3000</small>
            </label>

            <div className="photoToggle">
              <span>Face Background</span>
              <button type="button"><i /></button>
            </div>

            <div className="talkingMeta photoMeta">
              <button type="button">Resolução <strong>720P</strong></button>
              <button type="button">10 créditos / 5s⌄</button>
            </div>
          </aside>

          <section className="talkingPhotoCanvas">
            <div className="photoUploadHero">
              <div className="uploadFileArt" />
              <p>Vamos criar algo incrível</p>
              <button type="button">↥ Choose an image or Drag & Drop</button>
              <small>Supports .jpg, .png, .jpeg up to 20 MB</small>
            </div>
            <div className="photoHistoryStrip">
              <strong>History Gallery</strong>
              <div>
                <button className="photoMini flower" type="button" />
                <button className="photoMini room" type="button" />
                <button className="photoMini eye" type="button" />
                <button type="button">Ver tudo ›</button>
              </div>
            </div>
            <div className="effectsCarousel">
              <strong>Effects</strong>
              <div>
                {['mariachi', 'paint', 'stone', 'mona'].map((effect) => (
                  <button className={`effectPhoto ${effect}`} type="button" key={effect} />
                ))}
                <button className="moreEffect" type="button">Ver tudo ›</button>
              </div>
            </div>
            <div className="photoCanvasFooter">
              <button type="button">↶ Recomeçar</button>
              <button type="button">ⓘ</button>
              <button className="photoGenerate" type="button">Gerar</button>
            </div>
          </section>
        </section>

        <section className="resultHistory photoResultHistory">
          <h2>Histórico de resultados</h2>
          <div>
            <span />
            <p>Não há aqui itens</p>
          </div>
        </section>

        <section className="communitySection talkingPhotoCommunity">
          <h2>Talking Photo Community</h2>
          <button className="communityMenu" type="button">☷</button>
          <div>
            {photoTags.map((tag) => (
              <button className={tag === 'All' ? 'active' : ''} type="button" key={tag}>{tag}</button>
            ))}
          </div>
          <div className="talkingPhotoMasonry">
            {talkingPhotoCards.map(([title, group, tone], index) => (
              <article className={`talkingPhotoCard photoTone${index % 10}`} key={`${title}-${index}`}>
                <div className={`talkingPhotoArt ${tone}`} />
                <strong>{title}</strong>
                <small>{group}</small>
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

function FaceSwapEditor() {
  const communityTags = ['All', 'Cosplay', 'Travel', 'Portrait', 'ID Photo', 'Graduate', 'Surreal', 'Fashion', 'Muscle', 'Popular', 'Couple', 'Dance', 'Gym'];

  return (
    <>
      <SiteHeader />
      <main className="generatorPage faceSwapPage">
        <GeneratorTopbar serviceLabel="Troca de rosto" />

        <section className="faceSwapHeader">
          <div className="generatorTitle">
            <span className="faceTitleIcon">◐</span>
            <h1>Face Swap</h1>
          </div>
          <div className="generatorHelp">
            <button type="button">Tutorial Videos ▣</button>
            <button type="button">Feedback ⓘ</button>
            <button type="button">Saber mais ↗</button>
          </div>
        </section>

        <section className="faceSwapWorkspace">
          <aside className="faceSwapControls">
            <nav className="swapTabs" aria-label="Face swap modes">
              <button className="active" type="button">Troca de rosto</button>
              <button type="button">Character Swap</button>
              <button type="button">Head Swap</button>
              <button type="button">›</button>
            </nav>

            <div className="uploadDetect">
              <strong>Upload & detect faces</strong>
              <button type="button">↥ Upload or choose effects</button>
            </div>

            <label className="swapSelect">
              Modelo
              <select defaultValue="Classic">
                <option>Classic</option>
                <option>Premium</option>
                <option>Studio</option>
              </select>
            </label>

            <label className="reAgeControl">
              <span>Re-Age</span>
              <input type="range" min="-30" max="30" defaultValue="0" />
              <small><span>-30</span><span>30</span></small>
            </label>

            <div className="faceSwapActions">
              <button className="refreshFace" type="button">↻</button>
              <button className="disabledGenerate" type="button">Gerar</button>
            </div>
          </aside>

          <section className="faceSwapTutorial">
            <h2>Tutorial</h2>
            <div className="faceTutorialGrid">
              <article className="faceTutorialOne">
                <div className="faceCardImage">
                  <span />
                </div>
                <b><span>1</span> Upload a photo or video with a face</b>
              </article>
              <article className="faceTutorialTwo">
                <div className="targetHeadPanel">
                  <strong>Target Head</strong>
                  <button type="button">↥ Upload</button>
                  <div>
                    {Array.from({ length: 6 }).map((_, index) => <i key={index} />)}
                  </div>
                </div>
                <b><span>2</span> Upload or select a target head you'd like to swap</b>
              </article>
              <article className="faceTutorialThree">
                <div className="settingsPanel">
                  <small>Model</small>
                  <strong>Popiplug Premium⌄</strong>
                  <small>Resolution</small>
                  <strong>480p⌄</strong>
                  <small>Number of videos</small>
                  <strong>4 videos⌄</strong>
                  <button type="button">Generate</button>
                </div>
                <b><span>3</span> Adjust the other settings to generate</b>
              </article>
            </div>
          </section>
        </section>

        <section className="communitySection faceSwapCommunity">
          <h2>Face Swap Community</h2>
          <button className="communityMenu" type="button">☷</button>
          <div>
            {communityTags.map((tag) => (
              <button className={tag === 'All' ? 'active' : ''} type="button" key={tag}>{tag}</button>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

function TalkingAvatarEditor() {
  const avatars = ['Luna', 'Emma casual', 'Aaron camisa', 'Andy social', 'Andy suit', 'Becki natural', 'Becki informal', 'Amy blazer'];
  const communityTags = ['All', 'Medicine', 'Education', 'Construction', 'Artisan', 'Service', 'Sales', 'Business', 'Marketing', 'Finance'];

  return (
    <>
      <SiteHeader />
      <main className="talkingAvatarPage">
        <GeneratorTopbar serviceLabel="Avatar falante" />

        <section className="talkingAvatarHeader">
          <div className="generatorTitle">
            <span className="talkingAvatarIcon">◉</span>
            <h1>Talking Avatar</h1>
          </div>
          <div className="generatorHelp">
            <button type="button">Feedback ⓘ</button>
            <button type="button">Saber mais ↗</button>
          </div>
        </section>

        <section className="talkingAvatarWorkspace">
          <aside className="talkingAvatarControls">
            <h2>Escolha Avatar</h2>
            <button className="createAvatarButton" type="button">＋ Create new</button>
            <div className="avatarGrid">
              {avatars.map((avatar, index) => (
                <button className={index === 0 ? 'selected' : ''} type="button" key={avatar}>
                  <span className={`avatarMini mini${index}`} />
                  <small>{avatar}</small>
                </button>
              ))}
            </div>
            <button className="viewAllAvatar" type="button">Ver tudo ›</button>

            <div className="scriptTabs">
              <button className="active" type="button">Script</button>
              <button type="button">Upload audio</button>
            </div>

            <label className="avatarScriptBox">
              <textarea defaultValue="Welcome to the Popiplug generative AI content creation tool. Enter any text here to generate a voice file." />
              <small>103/1000</small>
              <div className="scriptToolRow">
                {['◷', '✦', '❤', '☁', '♬', '☕', '◐', '⌁', '☞'].map((tool) => (
                  <button type="button" key={tool}>{tool}</button>
                ))}
              </div>
            </label>

            <div className="voiceRow">
              <button type="button">● Selecione ... ›</button>
              <button type="button">⌘ Preview Audio</button>
            </div>

            <label className="emotionSelect">
              Emoção
              <select defaultValue="Neutral">
                <option>Neutral</option>
                <option>Confident</option>
                <option>Friendly</option>
                <option>Energetic</option>
              </select>
            </label>
          </aside>

          <section className="talkingAvatarStage">
            <div className="avatarHeroVideo">
              <div className="mainPresenter" />
              <div className="popiplugWatermark">
                <img src="/brand/logo-small.jpeg" alt="POPIPLUG AI" />
                <strong>POPIPLUG<span> AI</span></strong>
              </div>
              <div className="avatarBubble" />
            </div>
            <div className="avatarStageControls">
              <button type="button">↶ Recomeçar</button>
              <button type="button">◉ Troca de rosto ⌄</button>
              <button type="button">⛶ 16:9⌄</button>
              <button type="button">▣ Image⌄</button>
              <button className="generateAvatar" type="button">Gerar</button>
            </div>
          </section>
        </section>

        <section className="resultHistory">
          <h2>Histórico de resultados</h2>
          <div>
            <span />
            <p>Não há aqui itens</p>
          </div>
        </section>

        <section className="communitySection talkingAvatarCommunity">
          <h2>Talking Avatar Community</h2>
          <button className="communityMenu" type="button">☷</button>
          <div>
            {communityTags.map((tag) => (
              <button className={tag === 'All' ? 'active' : ''} type="button" key={tag}>{tag}</button>
            ))}
          </div>
          <div className="talkingAvatarMasonry">
            {talkingAvatarCards.map(([title, group, tone], index) => (
              <article className={`talkingAvatarCard avatarTone${index % 9}`} key={`${title}-${index}`}>
                <div className={`talkingAvatarArt ${tone}`} />
                <strong>{title}</strong>
                <small>{group}</small>
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

function AvatarVideoEditor() {
  const [modalStep, setModalStep] = useState('login');
  const toolbarItems = ['Avatar', 'Texto', 'Tela', 'Mídia', 'Adesivos', 'Mais'];

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('type') === 'ppt') {
      setModalStep('upload');
    }
  }, []);

  return (
    <>
      <SiteHeader />
      <main className="avatarEditorPage">
        <GeneratorTopbar serviceLabel="Vídeo Avatar" />

        <section className="avatarEditorHeader">
          <div className="generatorTitle">
            <span className="avatarVideoIcon">▣</span>
            <h1>Vídeo Avatar</h1>
            <small>☁ auto saved 23:02:01</small>
          </div>
          <div className="avatarEditorActions">
            <button type="button">Menu principal ▣</button>
            <button type="button">Tutorial Videos ▣</button>
            <button type="button">Feedback ⓘ</button>
            <button disabled type="button">Visualização ▻</button>
            <button disabled type="button">Gerar ✓</button>
          </div>
        </section>

        <section className="avatarEditorWorkspace">
          <aside className="avatarScriptPanel">
            <h2><span>✎</span> Untitled Video</h2>
            <article className="avatarSceneCard">
              <div className="sceneHeader">
                <strong>1</strong>
                <button type="button">● Choose Avatar ›</button>
                <button type="button">≋ Choose Voice ›</button>
                <i>▸</i>
                <i>⋮</i>
              </div>
              <p>Introduza aqui o seu script ou <u>carregar áudio</u></p>
              <div className="sceneCounter">
                <span>0 / 5000</span>
                <div>
                  <button type="button">◷</button>
                  <button type="button">◎</button>
                  <button type="button">≋</button>
                  <button type="button">☷</button>
                </div>
              </div>
              <button className="addSceneFloating" type="button">＋ Adicionar uma nova cena</button>
            </article>
          </aside>

          <section className="avatarStagePanel">
            <div className="avatarStageTop">
              <div className="undoRedo">
                <button type="button">↶</button>
                <button type="button">↷</button>
              </div>
              <nav className="avatarTools" aria-label="Avatar editor tools">
                {toolbarItems.map((item) => (
                  <button type="button" key={item}><span>▣</span>{item}</button>
                ))}
              </nav>
            </div>
            <div className="avatarCanvas">
              <div className="canvasBlank" />
            </div>
            <div className="avatarTimeline">
              <div className="timelinePlay">▸</div>
              <div className="timelineMarker" />
              <button className="timelineClip" type="button"><strong>1</strong></button>
              <button className="timelineAdd" type="button">＋ Adicionar uma nova cena</button>
              <div className="timelineAvatar" />
            </div>
          </section>
        </section>

        {modalStep === 'login' && (
          <div className="modalBackdrop">
            <section className="loginModal" aria-label="Login POPIPLUG AI">
              <button className="modalClose" type="button" onClick={() => setModalStep('upload')}>×</button>
              <div className="modalBrand">
                <img src="/brand/logo-small.jpeg" alt="POPIPLUG AI" />
                <strong>POPIPLUG<span> AI</span></strong>
              </div>
              <h2>Bem-vindo à Popiplug!</h2>
              <button type="button" onClick={() => setModalStep('upload')}>G Entrar com o Google</button>
              <button type="button" onClick={() => setModalStep('upload')}>● Log in with Apple</button>
              <button type="button" onClick={() => setModalStep('upload')}>▦ SSO Login</button>
              <div className="loginDivider"><span />ou inicie sessão com e-mail<span /></div>
              <label>O seu e-mail<input placeholder="name@email.com" /></label>
              <label>Palavra-passe<input type="password" placeholder="••••••••" /></label>
              <a href="#">Esquecer?</a>
              <button className="loginSubmit" type="button" onClick={() => setModalStep('upload')}>Conecte-se</button>
            </section>
          </div>
        )}

        {modalStep === 'upload' && (
          <div className="modalBackdrop lighter">
            <section className="uploadModal" aria-label="Carregar PPT ou PDF">
              <button className="modalClose" type="button" onClick={() => setModalStep(null)}>×</button>
              <h2>Vídeo Avatar</h2>
              <div className="uploadModalBody">
                <aside>
                  <button type="button">▣ Selecione um modelo</button>
                  <button className="active" type="button">▣ Carregar PPT/ PDF</button>
                  <button type="button">▹ Transfer PDF/PPT to video</button>
                  <button type="button">＋ Construir de raiz</button>
                </aside>
                <main>
                  <h3>Carregar PPT/ PDF</h3>
                  <p>utilize cada página como fundo do vídeo</p>
                  <div className="uploadDrop">
                    <button type="button">▣ Tutorial Videos</button>
                    <div className="uploadFileArt" />
                    <strong>Arrastar e largar</strong>
                    <small>Supports .pdf & .ppt / up to 100MB</small>
                    <button className="uploadFileButton" type="button" onClick={() => setModalStep(null)}>↥ Upload file</button>
                  </div>
                </main>
              </div>
            </section>
          </div>
        )}
      </main>
    </>
  );
}

function AiVideoEditor() {
  const sidebarItems = ['Media', 'Results', 'Template', 'Avatar', 'Elements', 'Text', 'Music'];

  return (
    <>
      <SiteHeader />
      <main className="aiEditorPage">
        <GeneratorTopbar serviceLabel="Editor de vídeo de IA" />

        <section className="aiEditorShell">
          <nav className="aiEditorSidebar" aria-label="Editor tools">
            {sidebarItems.map((item, index) => (
              <button className={index === 0 ? 'active' : ''} type="button" key={item}>
                <span>{['▰', '▣', '▦', '♙', '□', 'T', '♫'][index]}</span>
                {item}
              </button>
            ))}
          </nav>

          <aside className="aiMediaPanel">
            <div className="mediaPanelHead">
              <h1>Add Media</h1>
              <button type="button">‹</button>
            </div>
            <button className="uploadMediaButton" type="button">↥ Upload File</button>
            <div className="mediaPanelEmpty" />
            <button className="mediaTrash" type="button">▥ Arraste o ficheiro aqui para o eliminar.</button>
          </aside>

          <section className="aiEditorMain">
            <header className="aiCanvasToolbar">
              <strong>AI Video Editor</strong>
              <div>
                <button type="button">16:9⌄</button>
                <button type="button">▧</button>
                <button disabled type="button">↶</button>
                <button disabled type="button">↷</button>
              </div>
              <button disabled type="button">Export ↗</button>
            </header>

            <section className="aiCanvasArea">
              <div className="aiCanvasFrame" />
              <aside className="aiRightTools">
                <button type="button">☷<span>Basic</span></button>
                <button type="button">✦<span>AI Tools</span></button>
              </aside>
            </section>

            <section className="aiTimeline">
              <div className="timelineActions">
                <button type="button">✂</button>
                <button type="button">▥</button>
                <span>▶</span>
                <strong>00:00 / 00:00</strong>
                <div>
                  <button type="button">⌕</button>
                  <button type="button">⊕</button>
                  <button type="button">⛶</button>
                </div>
              </div>
              <div className="timeRuler">
                {Array.from({ length: 11 }).map((_, index) => (
                  <span key={index}>00:{String(index).padStart(2, '0')}</span>
                ))}
              </div>
              <div className="timelineDrop">
                <p>Add media to this project</p>
                <div className="timelineUser" />
              </div>
            </section>
          </section>
        </section>
      </main>
    </>
  );
}

function EcommerceProductAdsEditor() {
  const [modalStep, setModalStep] = useState('upload');
  const storyboard = ['Produto', 'Beneficio', 'Oferta', 'Lifestyle', 'CTA', 'Detalhe'];

  return (
    <>
      <SiteHeader />
      <main className="commerceAdsPage">
        <GeneratorTopbar serviceLabel="E-commerce Product Ads" />

        <section className="commerceHero">
          <p className="eyebrow">POPIPLUG AI</p>
          <h1>E-commerce Product Ads</h1>
          <p>Crie anúncios de produto com roteiro, avatar, cortes curtos e variações para marketplaces e redes sociais.</p>
          <div>
            <button type="button" onClick={() => setModalStep('upload')}>Criar novo anúncio</button>
            <button type="button" onClick={() => setModalStep('credits')}>Explorar Addon</button>
          </div>
        </section>

        <section className="commerceWorkspace">
          <aside>
            <h2>Storyboard</h2>
            <div className="commerceShots">
              {storyboard.map((shot, index) => (
                <button className={index === 0 ? 'active' : ''} type="button" key={shot}>
                  <span>{index + 1}</span>
                  {shot}
                </button>
              ))}
            </div>
            <button className="commerceUpload" type="button" onClick={() => setModalStep('upload')}>↥ Carregar produto</button>
          </aside>

          <section className="commercePreview">
            <div className="commerceStage">
              <div className="commerceProductMock" />
              <strong>Product showcase preview</strong>
              <p>Escolha uma imagem limpa do produto para gerar cenas, avatar e roteiro automaticamente.</p>
            </div>
            <div className="commerceActions">
              <button type="button" onClick={() => setModalStep('settings')}>Configurar vídeo</button>
              <button type="button" onClick={() => setModalStep('resolution')}>Download</button>
              <button className="primaryCommerce" type="button" onClick={() => setModalStep('credits')}>Unlock Pro</button>
            </div>
          </section>
        </section>

        {modalStep === 'upload' && (
          <div className="commerceModalBackdrop">
            <section className="commerceModal uploadCommerceModal">
              <button className="modalClose" type="button" onClick={() => setModalStep(null)}>×</button>
              <h2>E-commerce Product Ads</h2>
              <p>Create your e-commerce product showcase ads</p>
              <div className="commerceDrop">
                <span>▢</span>
                <strong>Drag & Drop product image</strong>
                <button type="button" onClick={() => setModalStep('resolution')}>↥ Carregar</button>
                <small>Clear front and center of a single product; Clean background with no human inside</small>
              </div>
              <div className="commerceOr"><span />or<span /></div>
              <div className="commerceLinkRow">
                <label>↗<input placeholder="Please enter an Amazon or TikTok link" /></label>
                <button type="button" onClick={() => setModalStep('settings')}>✓</button>
              </div>
            </section>
          </div>
        )}

        {modalStep === 'resolution' && (
          <div className="commerceModalBackdrop">
            <section className="commerceModal resolutionCommerceModal">
              <button className="modalClose" type="button" onClick={() => setModalStep(null)}>×</button>
              <h2>The resolution of this asset is too high</h2>
              <p>Upgrade to Pro to keep the original quality, or downscale the file and continue.</p>
              <div className="resolutionCompare">
                <article>
                  <h3>SD (Basic)</h3>
                  <div className="sdPortrait" />
                  <strong>720 x 1024 PX</strong>
                </article>
                <article>
                  <h3>HD (Pro and above)</h3>
                  <div className="hdPortrait" />
                  <strong>1792 x 2304 PX</strong>
                </article>
              </div>
              <footer>
                <button type="button" onClick={() => setModalStep('settings')}>Downscale & Continue</button>
                <button type="button" onClick={() => setModalStep('credits')}>Unlock HD</button>
              </footer>
            </section>
          </div>
        )}

        {modalStep === 'settings' && (
          <div className="commerceModalBackdrop">
            <section className="commerceModal settingsCommerceModal">
              <button className="modalClose" type="button" onClick={() => setModalStep(null)}>×</button>
              <h2>E-commerce Product Ads</h2>
              <p>Create your e-commerce product showcase ads</p>
              <div className="settingsGrid">
                <label>Storyboard shots<select defaultValue="9"><option>9</option><option>6</option><option>12</option></select></label>
                <label>Duração do vídeo<select defaultValue="8s"><option>8s</option><option>15s</option><option>30s</option></select></label>
              </div>
              <label className="commerceScript">Argumento<textarea placeholder="Insert scripts here or upload or record audio" /><small>0/1000</small></label>
              <div className="settingsGrid three">
                <label>Qualidade<select defaultValue="720p"><option>720p</option><option>1080p</option><option>4K</option></select></label>
                <label>Number of videos<select defaultValue="1"><option>1</option><option>2</option><option>4</option></select></label>
                <button type="button">Avatar <span>Click to select an avatar ›</span></button>
              </div>
              <label className="commerceScript small">Custom prompt<textarea placeholder="Describe here if you want your avatar to have certain emotional or facial expression. It's optional~" /><small>0/500</small></label>
              <footer>
                <button type="button" onClick={() => setModalStep('upload')}>‹ Costas</button>
                <button disabled type="button">Gerar 30 ◎ Pro</button>
              </footer>
            </section>
          </div>
        )}

        {modalStep === 'credits' && (
          <div className="commerceModalBackdrop">
            <section className="commerceModal creditsCommerceModal">
              <button className="modalClose" type="button" onClick={() => setModalStep(null)}>×</button>
              <h2>Popiplug API Pricing</h2>
              <p>Scaleable and Fast. Flexible solutions for your AI needs.</p>
              <div className="creditPlans">
                {[400, 600, 800, 1000, 1500, 2000].map((credits, index) => (
                  <article key={credits}>
                    <span>◎</span>
                    <strong>{credits} Credits</strong>
                    <h3>${[24, 36, 48, 57, 81, 102][index]}</h3>
                    <small>Valid for 90 days</small>
                    <div><button type="button">−</button><input defaultValue="1" /><button type="button">＋</button></div>
                    <button type="button">Purchase</button>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </>
  );
}

function ImageGeneratorEditor() {
  const [mode, setMode] = useState('text-to-image');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('type') === 'image-to-image') {
      setMode('image-to-image');
    }
  }, []);

  const isImageToImage = mode === 'image-to-image';
  const effectThumbs = isImageToImage
    ? ['Korean Base...', 'Football Sce...', 'Soccer Scene', 'F1 Scene']
    : ['Red Nose B...', 'Chef Rabbit', 'Forest in a B...', 'Cute Dog'];

  return (
    <>
      <SiteHeader />
      <main className="imageGeneratorPage">
        <GeneratorTopbar serviceLabel={isImageToImage ? 'Imagem para imagem' : 'Gerador de imagens'} />

        <section className="imageGeneratorHeader">
          <div className="generatorTitle">
            <span className="titleIcon">▣</span>
            <h1>Gerador de imagens</h1>
          </div>
          <nav className="imageModeTabs" aria-label="Image generator modes">
            <a className={isImageToImage ? 'active' : ''} href="/pt-pt/apps/image-generator/edit?type=image-to-image">Imagem para imagem</a>
            <a className={!isImageToImage ? 'active' : ''} href="/pt-pt/apps/image-generator/edit?type=text-to-image">Texto para imagem</a>
          </nav>
          <div className="generatorHelp">
            <button type="button">Tutorial Videos ▣</button>
            <button type="button">Feedback ⓘ</button>
            <button type="button">Saber mais ↗</button>
          </div>
        </section>

        <section className="imageGeneratorWorkspace">
          <aside className="imageGeneratorControls">
            {isImageToImage && (
              <nav className="referenceTabs" aria-label="Reference modes">
                <button className="active" type="button">Combine References</button>
                <button type="button">Batch Generate <span>Pro</span></button>
              </nav>
            )}

            <div className="imageEffectPreview">
              <button type="button">✎ Escolha os efeitos</button>
              <div>
                {effectThumbs.map((item, index) => (
                  <span className={`imageEffectThumb thumb${index}`} key={item}>{item}</span>
                ))}
                <span className="moreThumb">•••</span>
              </div>
            </div>

            <div className="imageModelBlock">
              <h2>Modelo <strong>GPT Image 2 & Wan 2.7 Pro</strong></h2>
              <button type="button">
                <span>♨</span>
                Nano Banana Pro
                <small>Pro</small>
                <b>Hot</b>
                <i>Choose model ›</i>
              </button>
              <p>Effects and parameters may change when switching models.</p>
            </div>

            <label className="imagePromptBox">
              {isImageToImage && (
                <span className="referenceUpload">
                  <small>Select reference image (up to 14 pics)</small>
                  <button type="button">＋</button>
                </span>
              )}
              <textarea defaultValue="A glowing jellyfish floating gently among misty trees, soft bioluminescent light illuminating the forest, surreal and dreamlike atmosphere" />
              <button type="button">✿ AI Prompt</button>
              <small>138 / 15000</small>
            </label>

            <button className="imageGenerateButton" type="button">Gerar <span>{isImageToImage ? '40' : '36'} ◎</span></button>

            <div className="imageSettingsGrid">
              <button type="button">◈ 4 Images⌄</button>
              <button type="button">□ 1:1⌄</button>
              <button type="button">⛶ 4K⌄</button>
            </div>
            <button className="imageLightButton" type="button">☼ Light: None <span>›</span></button>
            <div className="unlimitedRow imageUnlimited">
              <span>Unlimited Mode ⓘ <strong>ProMax</strong></span>
              <button aria-label="Unlimited Mode" type="button"><i /></button>
            </div>
          </aside>

          <section className="imageGeneratorCanvas">
            <div className="lockedGenerator">
              <div className="uploadFileArt" />
              <h2>Log in to unlock the experience</h2>
              <p>Generations will appear here</p>
              <button type="button">Log in now ›</button>
            </div>
            <div className="imageUserBubble" />
          </section>
        </section>

        <section className="imageGeneratorPlaceholder" aria-label="Generated gallery placeholder" />
      </main>
    </>
  );
}

function VoiceLabEditor() {
  const [mode, setMode] = useState('text-to-speech');
  const sliders = [
    ['Velocidade', 'Mais devagar', 'Mais rápido', 60],
    ['Estabilidade', 'Mais variável', 'Mais estável', 50],
    ['Semelhança', 'Baixo', 'Alto', 75],
    ['Exagero de estilo', 'Nenhum', 'Exagerado', 0]
  ];
  const isClone = mode === 'voice-clone';
  const isChanger = mode === 'voice-changer';
  const isAudioUploadMode = isClone || isChanger;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setMode(params.get('type') || 'text-to-speech');
  }, []);

  return (
    <>
      <SiteHeader />
      <main className="voiceLabPage">
        <GeneratorTopbar serviceLabel={isChanger ? 'Modificador de voz' : isClone ? 'Clone de Voz' : 'Texto para voz'} />

        <section className="voiceLabHeader">
          <div className="generatorTitle">
            <span className="voiceTitleIcon">▮▮▮</span>
            <h1>Voice Generator</h1>
          </div>
          <nav className="voiceLabTabs" aria-label="Voice generator modes">
            <a className={!isAudioUploadMode ? 'active' : ''} href="/pt-pt/apps/voice-lab/edit?type=text-to-speech">Texto para voz</a>
            <a className={isClone ? 'active' : ''} href="/pt-pt/apps/voice-lab/edit?type=voice-clone">Clone de Voz</a>
            <a className={isChanger ? 'active' : ''} href="/pt-pt/apps/voice-lab/edit?type=voice-changer">Modificador de voz</a>
          </nav>
          <div className="generatorHelp">
            <button type="button">Feedback ⓘ</button>
            <button type="button">Saber mais ↗</button>
          </div>
        </section>

        <section className="voiceLabWorkspace">
          {isAudioUploadMode ? (
            <aside className="voiceCloneUploadPanel">
              <div className="cloneUploadCenter">
                <button className="cloneUploadButton" type="button">↥ Carregar um ficheiro ou arrastar e largar</button>
                <p>Ficheiro áudio ou vídeo, até {isChanger ? '50MB' : '30MB'}, mínimo de 5s.</p>
                <div className="cloneDivider"><span />or<span /></div>
                <button className="recordVoiceButton" type="button">🎙 Gravar áudio</button>
                <small>{isChanger ? 'A duração do áudio deve ser superior a 5s.' : 'A duração do áudio deve estar entre 5s e 60s.'}</small>
                <section className="materialsHistory">
                  <h2>Materials history</h2>
                  <div>
                    <button type="button"><i /></button>
                    <button type="button"><i /></button>
                    <button type="button"><i /></button>
                    <button type="button">Ver tudo ›</button>
                  </div>
                </section>
              </div>
            </aside>
          ) : (
            <aside className="voiceScriptPanel">
              <label className="voiceScriptBox">
                <span>Argumento</span>
                <textarea defaultValue="Welcome to POPIPLUG! Transform your text into high-quality speech in seconds. Just type your script here and click Generate to get started!" />
                <footer>
                  <button type="button">◷</button>
                  <a href="/pt-pt/pricing">Upgrade to 5K character limit</a>
                  <small>136 / 1000</small>
                  <button type="button">✺ Refinar script</button>
                </footer>
              </label>
            </aside>
          )}

          <section className="voiceSettingsPanel">
            {isClone ? (
              <div className="voiceCloneSettings">
                <label>Nome da voz<input defaultValue="My Voice 20260527" /></label>
                <label>Modelo<button type="button">✾ Popiplug <i>⌄</i></button></label>
                <label>Definições de tags (selecione tags para facilitar a filtragem)<button type="button">Género, Idade, Estilo, Cenário <i>⌄</i></button></label>
              </div>
            ) : isChanger ? (
              <>
                <label className="voiceSelect">
                  <span>Saída de voz</span>
                  <button type="button">🌐 Selecione uma voz <i>›</i></button>
                </label>

                <div className="voiceSliderStack voiceChangerSliders">
                  {sliders.slice(1).map(([label, left, right, value]) => (
                    <label className="voiceSlider" key={label}>
                      <span>{label} ⓘ</span>
                      <input type="range" min="0" max="100" defaultValue={value} />
                      <small><b>{left}</b><b>{right}</b></small>
                    </label>
                  ))}
                </div>

                <div className="speakerBoost">
                  <strong>Aumento de volume do altifalante ⓘ</strong>
                  <button aria-label="Aumento de volume do altifalante" type="button"><i /></button>
                </div>
              </>
            ) : (
              <>
                <label className="voiceSelect">
                  <span>Voz <small>Recomendaremos a voz com melhor desempenho com base no idioma do seu script.</small></span>
                  <button type="button">🌐 Selecione uma voz <i>›</i></button>
                </label>

                <div className="voiceSliderStack">
                  {sliders.map(([label, left, right, value]) => (
                    <label className="voiceSlider" key={label}>
                      <span>{label} ⓘ</span>
                      <input type="range" min="0" max="100" defaultValue={value} />
                      <small><b>{left}</b><b>{right}</b></small>
                    </label>
                  ))}
                </div>

                <div className="speakerBoost">
                  <strong>Aumento de volume do altifalante ⓘ</strong>
                  <button aria-label="Aumento de volume do altifalante" type="button"><i /></button>
                </div>
              </>
            )}

            <footer className="voiceActionRow">
              <button type="button">↶ Reset options</button>
              <button className="voiceGenerate" type="button">Gerar {isAudioUploadMode && <span>Pro</span>}</button>
            </footer>
            <div className="voiceUserBubble" />
          </section>
        </section>
      </main>
    </>
  );
}

function StreamingAvatarEditor() {
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [isAvatarFilterOpen, setIsAvatarFilterOpen] = useState(false);
  const [activeAvatar, setActiveAvatar] = useState('');
  const selectedAvatar = streamingAvatarCases.find(([, , tone]) => tone === activeAvatar);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setActiveAvatar(params.get('avatar') || '');
  }, []);

  return (
    <>
      <main className="streamingAvatarPage">
        <GeneratorTopbar serviceLabel="Transmissao de Avatar" />

        <section className="streamingHeader">
          <div>
            <span className="streamingIcon">◖</span>
            <h1>Transmissão de Avatar</h1>
          </div>
          <nav>
            <button type="button">Base de conhecimento ⌄</button>
            <button type="button">Tutorial Videos ▣</button>
            <button type="button">Partilhar ⇧</button>
            <button type="button">Feedback ⓘ</button>
            <button type="button">Saber mais ↗</button>
          </nav>
        </section>

        <section className="streamingStage">
          <div className="streamingModeTabs">
            <button className="active" type="button">Conversa</button>
            <button type="button">Repetir</button>
          </div>
          {selectedAvatar ? (
            <div className="streamingActiveAvatar">
              <div className={`streamingCaseVisual ${selectedAvatar[2]}`}>
                <span />
              </div>
              <h2>{selectedAvatar[0]}</h2>
              <p>{selectedAvatar[1]}</p>
            </div>
          ) : (
            <div className="streamingLoader" aria-label="A carregar" />
          )}
          <div className="streamingAvatarBubble" />
          <div className="streamingConsole">
            <button type="button"><span>◉</span>Avatar</button>
            <button className="talkButton" type="button">Vamos conversar</button>
            <button type="button"><span>🇬🇧</span>Idioma</button>
            <button type="button"><span>▥</span>Voz</button>
          </div>
        </section>

        <section className="streamingCases">
          <h2>Try a different use case?</h2>
          <div>
            {streamingAvatarCases.map(([title, text, tone, chatLabel]) => (
              <article key={title}>
                <div className={`streamingCaseVisual ${tone}`}>
                  <span />
                  <a href={`/pt-pt/apps/streaming-avatar/edit?avatar=${tone}`}>
                    <i>▤</i>
                    {chatLabel}
                    <b>›</b>
                  </a>
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
          <button className="customizeStreamingButton" type="button" onClick={() => setIsAvatarModalOpen(true)}>
            Customize Streaming Avatar for your business
          </button>
        </section>

        {isAvatarModalOpen ? (
          <div className="streamingModalBackdrop" role="presentation">
            <section className="streamingAvatarModal" role="dialog" aria-modal="true" aria-label="Avatar">
              <header>
                <h2>Avatar</h2>
                <button aria-label="Fechar" type="button" onClick={() => setIsAvatarModalOpen(false)}>×</button>
              </header>
              <div className="avatarModalTabs">
                <button className="active" type="button">Public avatar</button>
                <button type="button">My avatar</button>
              </div>
              <div className="avatarModalFilters">
                <label>
                  <input placeholder="Pesquisa" />
                  <span>⌕</span>
                </label>
                <div className="avatarFilterSelect">
                  <button className={isAvatarFilterOpen ? 'open' : ''} type="button" onClick={() => setIsAvatarFilterOpen((current) => !current)}>
                    Tudo <span>{isAvatarFilterOpen ? '⌃' : '⌄'}</span>
                  </button>
                  {isAvatarFilterOpen ? (
                    <div className="avatarFilterMenu">
                      {avatarFilterGroups.map(([label, count]) => (
                        <button type="button" key={label}>
                          <span>{label}</span>
                          <small>{count}</small>
                          {count ? <i>›</i> : null}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div>
                  <button className="active" aria-label="Vista horizontal" type="button">▭</button>
                  <button aria-label="Vista vertical" type="button">▯</button>
                </div>
              </div>
              <div className="avatarModalEmpty">
                <span />
              </div>
            </section>
          </div>
        ) : null}
      </main>
    </>
  );
}

export default function ProductEditShell({ slug }) {
  const product = findProduct(slug);

  if (product.slug === 'image-to-video') {
    return <ImageToVideoEditor />;
  }

  if (product.slug === 'video-translation') {
    return <VideoTranslationEditor />;
  }

  if (product.slug === 'text-to-video') {
    return <TextToVideoEditor />;
  }

  if (product.slug === 'video-to-video') {
    return <VideoToVideoEditor />;
  }

  if (product.slug === 'talking-photo') {
    return <TalkingPhotoEditor />;
  }

  if (product.slug === 'talking-avatar') {
    return <TalkingAvatarEditor />;
  }

  if (product.slug === 'face-swap') {
    return <FaceSwapEditor />;
  }

  if (product.slug === 'avatar-video') {
    return <AvatarVideoEditor />;
  }

  if (product.slug === 'ai-video-editor') {
    return <AiVideoEditor />;
  }

  if (product.slug === 'ecommerce-product-ads') {
    return <EcommerceProductAdsEditor />;
  }

  if (product.slug === 'image-generator') {
    return <ImageGeneratorEditor />;
  }

  if (product.slug === 'voice-lab') {
    return <VoiceLabEditor />;
  }

  if (product.slug === 'streaming-avatar') {
    return <StreamingAvatarEditor />;
  }

  // Pagina real (video + cores) para os 19 servicos que antes mostravam
  // so o formulario generico.
  if (landingSlugs.has(product.slug)) {
    return <ServiceLanding product={product} />;
  }

  return (
    <>
      <SiteHeader />
      <main className="productAppPage serviceBackground">
        <section className="appHero compactHero">
          <p className="eyebrow">{product.group}</p>
          <h1>{product.name}</h1>
          <p>{product.description}</p>
        </section>

        <section className="appEditor">
          <form className="editorPanel glassPanel">
            <UploadBox />
            <label>Project name<input defaultValue={`${product.name} - POPIPLUG`} /></label>
            <label>Prompt or instruction<textarea defaultValue={product.description} /></label>
            <div className="twoCol">
              <label>Output format<select defaultValue="Vertical 9:16"><option>Vertical 9:16</option><option>Square 1:1</option><option>Horizontal 16:9</option></select></label>
              <label>Quality<select defaultValue="Pro"><option>Fast</option><option>Pro</option><option>4K</option></select></label>
            </div>
            <button className="signupBtn wide" type="button">Generate with POPIPLUG AI</button>
          </form>
          <aside className="editorPreview glassPanel">
            <div className="previewScreen"><span>{product.name}</span></div>
            <div className="previewMeta"><strong>Ready for backend</strong><small>This screen will call /api/jobs and /api/render.</small></div>
          </aside>
        </section>
      </main>
    </>
  );
}
