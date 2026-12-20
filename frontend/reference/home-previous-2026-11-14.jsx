'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Autoplay } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import SiteHeader from '../components/SiteHeader';
import { appConfig } from '../lib/config';

const heroTabs = [
  ['Fazer Videos', '/pt-pt/apps/image-to-video/edit'],
  ['Criar imagem', '/pt-pt/apps/image-generator/edit?type=text-to-image'],
  ['Agente inteligente', '/app/models']
];

const promptChips = ['Seedance 2.0', 'Kling', 'Flux Schnell', 'Wan Video', 'Avatar UGC'];

const modelRail = [
  ['Seedance 2.0', 'Transforme imagens em cenas com movimento', 'rail-purple'],
  ['Kling 2.6', 'Movimento cinematografico para campanhas', 'rail-blue'],
  ['GPT Image 2.0', 'Controle visual para imagem profissional', 'rail-gray'],
  ['Wan Video', 'Narrativas rapidas com prompt e imagem', 'rail-gold'],
  ['Flux Schnell', 'Criacao visual veloz para redes sociais', 'rail-cyan']
];

const leaderLogos = ['Forbes', 'Alibaba Cloud', 'Kling', 'Google Cloud', 'Microsoft'];

const quickCreate = [
  ['Creator UGC', 'Video com roteiro e avatar para anuncios.', '/pt-pt/apps/talking-avatar/edit'],
  ['Produto comercial', 'Fotos e videos de produto em poucos passos.', '/pt-pt/apps/ecommerce-product-ads/edit'],
  ['Avatar social', 'Personagens falando para vendas e suporte.', '/pt-pt/apps/streaming-avatar/edit'],
  ['Imagem editorial', 'Crie visual premium para marca e campanha.', '/pt-pt/apps/image-generator/edit?type=text-to-image'],
  ['Video cinematico', 'Transforme prompt em cena pronta para publicar.', '/pt-pt/apps/text-to-video/edit']
];

const avatarCircles = ['Luna', 'Nicolas', 'Mika', 'Aria', 'Sofia'];

const videoCards = [
  ['Video para anuncio', 'video-news'],
  ['Arte em movimento', 'video-mona'],
  ['Cena urbana', 'video-taxi'],
  ['Treino de produto', 'video-run'],
  ['Loja premium', 'video-store'],
  ['Moda criativa', 'video-fashion']
];

const imageCards = [
  ['Retrato editorial', 'image-couple'],
  ['Produto com textura', 'image-product'],
  ['Poster pop', 'image-poster'],
  ['Catalogo de loja', 'image-shop'],
  ['Lifestyle criativo', 'image-beauty']
];

const effectCards = [
  ['Troca de rosto', 'Face Swap', 'fx-face'],
  ['Cenario cinematico', 'Video IA', 'fx-cinema'],
  ['Anime realista', 'Imagem IA', 'fx-anime'],
  ['Produto viral', 'Ads IA', 'fx-ads'],
  ['Avatar falante', 'Avatar', 'fx-avatar'],
  ['Look fashion', 'Imagem IA', 'fx-fashion'],
  ['Camera orbit', 'Video IA', 'fx-orbit'],
  ['Cartaz premium', 'Design', 'fx-poster']
];

const models = ['GPT Image', 'Flux', 'Kling', 'Wan', 'Veo', 'Hailuo', 'PixVerse', 'Seedance', 'Popiplug Agent'];

const fallbackCommunity = [
  ['Festival Neon', 'Flux', 'masonry-a'],
  ['Cenario esportivo', 'Kling', 'masonry-b'],
  ['Personagem anime', 'Wan', 'masonry-c'],
  ['Trailer urbano', 'Seedance', 'masonry-d'],
  ['Campanha social', 'Popiplug', 'masonry-e'],
  ['Produto premium', 'GPT Image', 'masonry-f'],
  ['Retrato cinematico', 'Flux', 'masonry-g'],
  ['Video curto', 'Kling', 'masonry-h']
];

const communityGroups = [
  ['Design de Produto', 'Crie imagens para lojas e anuncios.', 'group-a'],
  ['Videos Curtos', 'Roteiros prontos para Reels e Shorts.', 'group-b'],
  ['Avatares Comerciais', 'Apresentadores para marcas e cursos.', 'group-c'],
  ['Criadores UGC', 'Comunidade para criativos de marketing.', 'group-d'],
  ['Imagem Editorial', 'Retratos, posters e artes visuais.', 'group-e']
];

const reviews = [
  ['A plataforma ficou rapida para testar campanhas sem abrir cinco ferramentas diferentes.', 'Mariana, marketing'],
  ['Uso para criar roteiros, imagens e videos curtos no mesmo fluxo.', 'Lucas, criador'],
  ['O painel de comunidade ajuda a encontrar ideias novas para clientes.', 'Renata, agencia'],
  ['As rotas de video e avatar deixaram o projeto pronto para escalar.', 'Diego, produto'],
  ['A experiencia premium passa mais confianca para usuarios novos.', 'Sofia, vendas'],
  ['O sistema de creditos conecta bem com as ferramentas de IA.', 'Andre, tecnologia']
];

const toolTags = [
  'Image to Video', 'Text to Video', 'Video to Video', 'Talking Avatar', 'Streaming Avatar',
  'Face Swap', 'Image Generator', 'Voice Clone', 'Voice Changer', 'UGC Ads', 'Product Photo',
  'Background Change', 'Jarvis Moderator', 'AI Video Editor', 'Logo Generator', 'Shorts Generator'
];

function fade(delay = 0) {
  return {
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.18 },
    transition: { duration: 0.55, delay }
  };
}

function VisualCard({ title, tone, href = '/pt-pt/apps/image-to-video/edit' }) {
  return (
    <a className="homeVisualCard" href={href}>
      <div className={`homeVisualArt ${tone}`} />
      <strong>{title}</strong>
    </a>
  );
}

function PredictionCard({ item }) {
  const style = item.image ? { backgroundImage: `url(${item.image})` } : undefined;

  return (
    <a className={`homeMasonryCard ${item.image ? 'hasImage' : item.className || ''}`} href={item.href || '/pt-pt/apps/image-to-video/edit'} style={style}>
      <span>{item.model || 'Popiplug'}</span>
      <strong>{item.title}</strong>
      <em>Criar agora</em>
    </a>
  );
}

export default function Home() {
  const [community, setCommunity] = useState([]);

  useEffect(() => {
    let active = true;

    fetch(`${appConfig.apiUrl}/models/predictions`, { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (!active || !Array.isArray(payload?.data) || payload.data.length === 0) return;

        setCommunity(payload.data.map((prediction) => ({
          title: prediction.job?.prompt || prediction.model || 'Criacao Popiplug',
          model: prediction.model?.split('/').pop() || prediction.provider || 'Prediction',
          image: prediction.asset?.url,
          href: '/pt-pt/workspace/6a092974f9ae4ca03b84705f/library'
        })));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const communityCards = useMemo(() => (
    community.length > 0
      ? community
      : fallbackCommunity.map(([title, model, className]) => ({ title, model, className }))
  ), [community]);

  return (
    <>
      <SiteHeader />
      <main className="seaInspiredHome">
        <section className="homeHero">
          <div className="homeGlow left" aria-hidden="true" />
          <div className="homeGlow right" aria-hidden="true" />

          <motion.div className="homeHeroInner" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }}>
            <h1>Plataforma e Comunidade de Criacao de IA Tudo-em-Um</h1>
            <p>Transforme suas ideias em imagens, videos e personagens em minutos. Crie, remixe e compartilhe com a comunidade.</p>

            <div className="homePromptComposer">
              <div className="homePromptTabs">
                {heroTabs.map(([label, href], index) => (
                  <a className={index === 0 ? 'active' : ''} href={href} key={label}>
                    {label}
                    {index === 2 ? <span>Beta</span> : null}
                  </a>
                ))}
              </div>
              <div className="homePromptBox">
                <button aria-label="Adicionar arquivo" type="button">+</button>
                <textarea aria-label="Prompt principal" placeholder="Combine imagem, texto e movimento para descrever a cena que deseja gerar. Exemplo: criador em estudio neon, camera orbit, luz roxa, cinematico." />
                <a href="/pt-pt/apps/image-to-video/edit">Criar</a>
              </div>
              <div className="homePromptChips">
                {promptChips.map((chip) => <a href="/pt-pt/apps/image-to-video/edit" key={chip}>{chip}</a>)}
              </div>
            </div>
          </motion.div>
        </section>

        <motion.section className="homeLeaders" {...fade()}>
          <span>Recomendado por Plataformas Lideres</span>
          <p>POPIPLUG AI organiza criacao visual, video, avatar e voz em um studio profissional.</p>
          <div>{leaderLogos.map((logo) => <strong key={logo}>{logo}</strong>)}</div>
        </motion.section>

        <motion.section className="homeQuickCreate" {...fade()}>
          <div className="homeSectionTitle">
            <h2>O Que Voce Vai Criar Hoje?</h2>
            <p>Escolha um fluxo e comece com uma tela pronta para producao.</p>
          </div>
          <div className="homeHorizontalCards">
            {quickCreate.map(([title, text, href], index) => (
              <a className={`quickCard quick-${index}`} href={href} key={title}>
                <span>{text}</span>
                <strong>{title}</strong>
              </a>
            ))}
          </div>
        </motion.section>

        <motion.section className="homeCharacterChat" {...fade()}>
          <div className="homeSectionTitle center">
            <h2>Chat Criativo de Personagens IA</h2>
            <p>Monte personagens, vozes e cenarios para experiencias de atendimento, educacao, vendas e entretenimento.</p>
          </div>
          <div className="avatarOrbit">
            {avatarCircles.map((name, index) => (
              <a className={`avatarBubble bubble-${index}`} href="/pt-pt/apps/streaming-avatar/edit" key={name}>
                <span />
                <strong>{name}</strong>
              </a>
            ))}
          </div>
          <blockquote>Crie personagens consistentes e transforme ideias em conversas, videos e campanhas.</blockquote>
        </motion.section>

        <motion.section className="homeVisualSection" {...fade()}>
          <div className="homeSectionTitle">
            <h2>Video de IA</h2>
            <p>Gere cenas, anuncios e historias com modelos de video conectados ao backend.</p>
          </div>
          <div className="homeVideoGrid">
            {videoCards.map(([title, tone]) => <VisualCard key={title} title={title} tone={tone} />)}
          </div>
          <a className="homeMoreButton" href="/pt-pt/apps/text-to-video/edit">Ver mais videos</a>
        </motion.section>

        <motion.section className="homeVisualSection" {...fade()}>
          <div className="homeSectionTitle">
            <h2>Imagem de IA</h2>
            <p>Crie imagens, produtos, posters e referencias visuais para qualquer campanha.</p>
          </div>
          <div className="homeImageGrid">
            {imageCards.map(([title, tone]) => <VisualCard key={title} title={title} tone={tone} href="/pt-pt/apps/image-generator/edit?type=text-to-image" />)}
          </div>
          <a className="homeMoreButton" href="/pt-pt/apps/image-generator/edit?type=text-to-image">Ver mais imagens</a>
        </motion.section>

        <motion.section className="homeModelBadges" {...fade()}>
          <div className="homeSectionTitle center">
            <h2>Modelos de IA</h2>
            <p>Conecte provedores e modelos em uma interface unica.</p>
          </div>
          <div>{models.map((model) => <a href="/pt-pt/pricing" key={model}>{model}</a>)}</div>
        </motion.section>

        <motion.section className="homeModelRail" {...fade()}>
          <Swiper modules={[Autoplay]} autoplay={{ delay: 2100, disableOnInteraction: false }} loop spaceBetween={12} slidesPerView={1.2} breakpoints={{ 720: { slidesPerView: 3 }, 1120: { slidesPerView: 5 } }}>
            {modelRail.map(([title, text, tone]) => (
              <SwiperSlide key={title}>
                <a className={`homeRailCard ${tone}`} href="/pt-pt/apps/image-to-video/edit">
                  <strong>{title}</strong>
                  <span>{text}</span>
                  <em>Experimente</em>
                </a>
              </SwiperSlide>
            ))}
          </Swiper>
        </motion.section>

        <motion.section className="homeCommunityMasonry" {...fade()}>
          <div className="homeSectionTitle center">
            <h2>Explore Criacoes da Comunidade POPIPLUG</h2>
            <p>Quando as Predictions da Replicate gerarem resultados, elas aparecem aqui automaticamente.</p>
          </div>
          <div className="masonryWall">
            {communityCards.map((item) => <PredictionCard item={item} key={`${item.title}-${item.model}`} />)}
          </div>
          <a className="homeMoreButton" href="/app/community">Explorar agora</a>
        </motion.section>

        <motion.section className="homeGroups" {...fade()}>
          <div className="homeSectionTitle">
            <h2>Escolha sua vibe, entre para uma comunidade</h2>
            <p>Organize criadores por estilo, ferramenta e objetivo.</p>
          </div>
          <div className="groupCards">
            {communityGroups.map(([title, text, tone]) => (
              <a className={tone} href="/app/community" key={title}>
                <span />
                <strong>{title}</strong>
                <p>{text}</p>
              </a>
            ))}
          </div>
        </motion.section>

        <motion.section className="homeReviews" {...fade()}>
          <div className="homeSectionTitle center">
            <h2>O Que Nossos Usuarios Estao Dizendo</h2>
            <p>Feedbacks internos para validar experiencia, velocidade e valor do produto.</p>
          </div>
          <div>
            {reviews.map(([text, author]) => (
              <article key={author}>
                <span>★★★★★</span>
                <p>{text}</p>
                <strong>{author}</strong>
              </article>
            ))}
          </div>
        </motion.section>

        <motion.section className="homeMobileApp" {...fade()}>
          <div>
            <span>Baixar</span>
            <h2>PopiPlug App</h2>
            <p>Leve seu studio de criacao para qualquer lugar com biblioteca, comunidade, historico e ferramentas conectadas.</p>
            <div className="storeButtons">
              <a href="/app">App Studio</a>
              <a href="/login">Entrar</a>
            </div>
            <div className="qrBox">POPIPLUG</div>
          </div>
          <div className="phoneMockups" aria-hidden="true">
            <span />
            <span />
          </div>
        </motion.section>

        <motion.section className="homeEffectsVault" {...fade()}>
          <div className="homeSectionTitle">
            <h2>Efeitos Visuais</h2>
            <p>Use templates criativos para acelerar a producao.</p>
          </div>
          <div className="effectsVaultGrid">
            {effectCards.map(([title, model, tone]) => (
              <a href="/pt-pt/effects" key={title}>
                <div className={`effectVaultArt ${tone}`} />
                <strong>{title}</strong>
                <span>{model}</span>
              </a>
            ))}
          </div>
          <a className="homeMoreButton" href="/pt-pt/effects">Ver mais efeitos</a>
        </motion.section>

        <motion.section className="homeToolsExplore" {...fade()}>
          <h2>Explore Mais Ferramentas, Efeitos e Estilos de IA</h2>
          <div>{toolTags.map((tag) => <a href="/app/models" key={tag}>{tag}</a>)}</div>
          <a className="homeMoreButton" href="/login">Crie Algo Hoje</a>
        </motion.section>

        <footer className="homeFooter">
          <div>
            <strong>POPIPLUG <span>AI</span></strong>
            <p>Videos, imagens, avatares, voz, agentes e anuncios em uma plataforma multimodal.</p>
          </div>
          <nav>
            <a href="/pt-pt/apps/image-to-video/edit">Video IA</a>
            <a href="/pt-pt/apps/image-generator/edit?type=text-to-image">Imagem IA</a>
            <a href="/pt-pt/apps/streaming-avatar/edit">Avatar IA</a>
            <a href="/pt-pt/pricing">Planos</a>
          </nav>
        </footer>
      </main>
    </>
  );
}
