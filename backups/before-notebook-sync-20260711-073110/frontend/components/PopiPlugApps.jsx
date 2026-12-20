'use client';

import Link from 'next/link';
import LazySection from './LazySection';
import { useMemo, useState } from 'react';

const popiApps = [
  {
    id: 'image',
    name: 'Image App',
    href: '/app/apps/image',
    launchHref: '/app/image',
    category: 'Criação visual',
    status: 'Ativo',
    description: 'Aplicativo para text to image, image to image, edição, upscaler, inpainting e assets visuais.',
    modules: ['Text to Image', 'Image to Image', 'Inpainting', 'Upscaler'],
    metrics: ['24 modelos', '8 presets', 'Fila rápida']
  },
  {
    id: 'video',
    name: 'Video App',
    href: '/app/apps/video',
    launchHref: '/app/video',
    category: 'Vídeo generativo',
    status: 'Ativo',
    description: 'Aplicativo para text to video, image to video, extensão, camera control e motion brush.',
    modules: ['Text to Video', 'Image to Video', 'Video Extend', 'Camera Control'],
    metrics: ['9 modelos', '4 formatos', 'Render assíncrono']
  },
  {
    id: 'voice',
    name: 'Voice App',
    href: '/app/apps/voice',
    launchHref: '/app/voice',
    category: 'Áudio e voz',
    status: 'Ativo',
    description: 'Aplicativo para text to speech, voice clone, voice changer, dub e translator.',
    modules: ['Text to Speech', 'Voice Clone', 'Voice Changer', 'Dub'],
    metrics: ['4 idiomas', '4 vozes', 'Clone seguro']
  },
  {
    id: 'music',
    name: 'Music App',
    href: '/app/apps/music',
    launchHref: '/app/music',
    category: 'Música IA',
    status: 'Ativo',
    description: 'Aplicativo para gerar músicas, trilhas de fundo, letras e efeitos sonoros.',
    modules: ['Music Generator', 'Background Music', 'Lyrics', 'Sound Effects'],
    metrics: ['4 gêneros', '60s max', 'Assets exportáveis']
  },
  {
    id: 'avatar',
    name: 'Avatar App',
    href: '/app/apps/avatar',
    launchHref: '/app/avatar',
    category: 'Personagens IA',
    status: 'Ativo',
    description: 'Aplicativo para avatar, talking avatar, AI influencer e AI presenter.',
    modules: ['Avatar', 'Talking Avatar', 'AI Influencer', 'AI Presenter'],
    metrics: ['Perfis públicos', 'Voz conectada', 'Vídeo conectado']
  },
  {
    id: 'agent',
    name: 'Agent App',
    href: '/app/apps/agent',
    launchHref: '/app/apps/agent',
    category: 'Automação',
    status: 'Estrutura pronta',
    description: 'Aplicativo para agentes com objetivos, ferramentas, memória operacional e execução por etapas.',
    modules: ['Agent Builder', 'Tools', 'Memory', 'Runs'],
    metrics: ['Workflows', 'API pronta', 'Logs de execução']
  },
  {
    id: 'chat',
    name: 'Chat App',
    href: '/app/apps/chat',
    launchHref: '/app/apps/chat',
    category: 'Conversas IA',
    status: 'Estrutura pronta',
    description: 'Aplicativo para chats com modelos, histórico, contexto, anexos e assistentes de criação.',
    modules: ['Chat', 'Assistants', 'Context', 'History'],
    metrics: ['Sessões', 'Prompts', 'Arquivos']
  }
];

const categories = ['Todos', 'Criação visual', 'Vídeo generativo', 'Áudio e voz', 'Música IA', 'Personagens IA', 'Automação', 'Conversas IA'];

function getApp(appId) {
  return popiApps.find((app) => app.id === appId) || null;
}

export default function PopiPlugApps({ appId }) {
  const [category, setCategory] = useState('Todos');
  const [query, setQuery] = useState('');
  const selectedApp = getApp(appId);

  const filteredApps = useMemo(() => {
    const term = query.trim().toLowerCase();
    return popiApps.filter((app) => {
      const matchesCategory = category === 'Todos' || app.category === category;
      const text = [app.name, app.category, app.description, ...app.modules, ...app.metrics].join(' ').toLowerCase();
      return matchesCategory && (!term || text.includes(term));
    });
  }, [category, query]);

  const heroTitle = selectedApp ? selectedApp.name : 'Aplicativos PopiPlug';
  const heroText = selectedApp
    ? selectedApp.description
    : 'Estrutura central dos aplicativos PopiPlug AI para imagem, vídeo, voz, música, avatar, agentes e chat.';

  return (
    <section className="popiAppsHub">
      <div className="popiAppsHero">
        <div>
          <span className="appEyebrow">Aplicativos PopiPlug</span>
          <h1>{heroTitle}</h1>
          <p>{heroText}</p>
        </div>
        <div className="popiAppsHeroActions">
          <Link href="/app/apps">Todos apps</Link>
          <Link href={selectedApp?.launchHref || '/app'}>Abrir app</Link>
        </div>
      </div>

      {selectedApp ? (
        <div className="popiAppDetail">
          <aside className={`popiAppPreview ${selectedApp.id}`}>
            <span>{selectedApp.category}</span>
            <strong>{selectedApp.name}</strong>
            <small>{selectedApp.status}</small>
          </aside>
          <section className="popiAppPanel">
            <header>
              <span className="popiAppBadge">{selectedApp.status}</span>
              <h2>Estrutura do aplicativo</h2>
            </header>
            <div className="popiAppModules">
              {selectedApp.modules.map((module) => <span key={module}>{module}</span>)}
            </div>
            <div className="popiAppMetrics">
              {selectedApp.metrics.map((metric) => <div key={metric}><strong>{metric}</strong><span>Capacidade</span></div>)}
            </div>
            <div className="popiAppActions">
              <Link href={selectedApp.launchHref}>Abrir studio</Link>
              <Link href="/app/projects">Projetos</Link>
              <Link href="/app/running">Fila</Link>
            </div>
          </section>
        </div>
      ) : (
        <>
          <div className="popiAppsToolbar">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar app, módulo ou capacidade..." />
            <div>
              {categories.map((item) => (
                <button className={item === category ? 'isActive' : ''} type="button" key={item} onClick={() => setCategory(item)}>{item}</button>
              ))}
            </div>
          </div>

          <LazySection className="popiAppsGrid" minHeight={520}>
            {filteredApps.map((app) => (
              <article className="popiAppCard" key={app.id}>
                <div className={`popiAppThumb ${app.id}`}>
                  <span>{app.category}</span>
                  <strong>{app.name}</strong>
                </div>
                <div>
                  <span className="popiAppBadge">{app.status}</span>
                  <h2>{app.name}</h2>
                  <p>{app.description}</p>
                </div>
                <div className="popiAppModules">
                  {app.modules.slice(0, 3).map((module) => <span key={module}>{module}</span>)}
                </div>
                <div className="popiAppActions">
                  <Link href={app.href}>Detalhes</Link>
                  <Link href={app.launchHref}>Abrir</Link>
                </div>
              </article>
            ))}
          </LazySection>
        </>
      )}
    </section>
  );
}




