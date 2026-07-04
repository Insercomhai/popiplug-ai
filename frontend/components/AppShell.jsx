'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';

const navItems = [
  { href: '/app', label: 'Início', icon: '🏠' },
  { href: '/app/image', label: 'Imagem IA', icon: '🎨' },
  { href: '/app/video', label: 'Vídeo IA', icon: '🎬' },
  { href: '/app/avatar', label: 'Avatar IA', icon: '🤖' },
  { href: '/app/voice', label: 'Voz IA', icon: '◍' },
  { href: '/app/music', label: 'Música IA', icon: '♫' },
  { href: '/app/prompt', label: 'Prompt Studio', icon: '✎' },
  { href: '/app/models', label: 'Modelos IA', icon: '📦' },
  { href: '/app/marketplace', label: 'Marketplace', icon: '▣' },
  { href: '/app/community', label: 'Comunidade', icon: '🌎' },
  { href: '/app/vip', label: 'VIP', icon: '💎' },
  { href: '/app/profile', label: 'Perfil', icon: '👤' },
  { href: '/app/sessions', label: 'Sessões', icon: '◉' },
  { href: '/app/security', label: 'Segurança', icon: '◇' },
  { href: '/app/settings', label: 'Configurações', icon: '⚙️' }
];

const createItems = [
  { href: '/app/image', title: 'Criar imagem', detail: 'Text to image, image to image, inpainting e upscaler.' },
  { href: '/app/video', title: 'Criar video', detail: 'Text to video, image to video, camera e motion brush.' },
  { href: '/app/avatar', title: 'Criar avatar', detail: 'Avatar, talking avatar, influencer e presenter.' },
  { href: '/app/voice', title: 'Criar voz', detail: 'Text to speech, clone, changer, dub e translator.' },
  { href: '/app/music', title: 'Criar musica', detail: 'Musica, trilhas, letras e efeitos sonoros.' },
  { href: '/app/prompt', title: 'Criar prompt', detail: 'Builder, templates, biblioteca, negativo e historico.' },
  { href: '/app/models', title: 'Explorar modelos', detail: 'Flux, Kling, Wan, Veo e modelos futuros.' },
  { href: '/app/marketplace', title: 'Abrir marketplace', detail: 'LoRAs, checkpoints, styles, templates, prompts e assets.' },
  { href: '/app/community', title: 'Abrir comunidade', detail: 'Feed, perfis publicos, curtidas e comentarios.' },
  { href: '/app/credits', title: 'Comprar creditos', detail: 'Planos, pagamentos, assinaturas e cupons.' },
  { href: '/app/developers', title: 'API publica', detail: 'REST, SDK, webhooks, API keys e playground.' },
  { href: '/app/apps', title: 'Abrir aplicativos', detail: 'Image, Video, Voice, Music, Avatar, Agent e Chat Apps.' }
];

const publicPreviewPaths = ['/app', '/app/image', '/app/video', '/app/avatar', '/app/voice', '/app/music', '/app/prompt', '/app/models', '/app/marketplace', '/app/community', '/app/credits', '/app/plans', '/app/billing', '/app/admin', '/app/developers', '/app/apps'];

const notifications = [
  'Seu backend Replicate esta pronto para receber novas predictions.',
  'Novos modelos de video foram adicionados ao painel.',
  'A biblioteca da comunidade usa imagens e videos gerados.'
];

function getInitials(user) {
  const value = user?.name || user?.email || 'P';
  return value.trim().slice(0, 1).toUpperCase();
}

function readUser() {
  try {
    return JSON.parse(localStorage.getItem('popiplug_user') || 'null');
  } catch {
    return null;
  }
}

export default function AppShell({ children }) {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [user, setUser] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);

  useEffect(() => {
    try {
      const token = window.localStorage.getItem('popiplug_token');
      const isPublicPreview = publicPreviewPaths.some((path) => pathname === path || pathname?.startsWith(`${path}/`));

      if (!token && isPublicPreview) {
        setUser({ name: 'Visitante POPIPLUG', email: 'preview@popiplug.ai', plan: 'preview', credits: 0 });
        setReady(true);
        setIsRedirecting(false);
        return;
      }

      if (!token) {
        const next = pathname && !pathname.startsWith('/login') ? pathname : '/app';
        setReady(false);
        setUser(null);
        setIsRedirecting(true);
        window.location.replace(`/login?next=${encodeURIComponent(next)}`);
        return;
      }

      setUser(readUser());
      setReady(true);
      setIsRedirecting(false);
    } catch {
      setReady(false);
      setUser(null);
      setIsRedirecting(true);
      window.location.href = '/login';
    }
  }, [pathname]);

  const activeLabel = useMemo(() => {
    const active = navItems.find((item) => pathname === item.href || (item.href !== '/app' && pathname?.startsWith(item.href)));
    return active?.label || 'Casa';
  }, [pathname]);

  function logout() {
    localStorage.removeItem('popiplug_token');
    localStorage.removeItem('popiplug_user');
    window.location.href = '/login';
  }

  if (!ready) {
    return (
      <main className="appLoading">
        <div className="appSpinner" />
        <p>{isRedirecting ? 'Redirecionando para login...' : 'Verificando acesso ao studio POPIPLUG AI...'}</p>
        <div className="appLoadingActions">
          <Link href="/login">Entrar</Link>
          <Link href="/">Voltar para homepage</Link>
        </div>
      </main>
    );
  }

  return (
    <div className="appShell">
      <aside className="appSidebar">
        <Link className="appBrand" href="/app">
          <span className="appBrandMark">P</span>
          <strong>POPIPLUG <em>AI</em></strong>
        </Link>

        <nav className="appNav" aria-label="Menu principal">
          {navItems.map((item) => (
            <Link className={pathname === item.href || (item.href !== '/app' && pathname?.startsWith(item.href)) ? 'active' : ''} href={item.href} key={item.href}>
              <span>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <Link className="appVipCard" href="/app/vip">
          <span>VIP</span>
          <strong>30% OFF & Unlimited Mode</strong>
          <small>Mais creditos, fila rapida e modelos premium.</small>
        </Link>
      </aside>

      <div className="appMain">
        <header className="appTopbar">
  <div>
    <span className="appEyebrow">POPIPLUG AI</span>
    <h1>{activeLabel}</h1>
  </div>

  <div className="appSearchBar">
    <input
      type="text"
      placeholder="Pesquisar modelos, videos, imagens, voz e musica..."
    />
  </div>

  <div className="appTopActions">
            <div className="appCredits">
              100 Créditos
            </div>

            <div className="appMenuAnchor">
              <button className="appCreateButton" type="button" onClick={() => setCreateOpen((value) => !value)}>+ Criar</button>
              <AnimatePresence>
                {createOpen ? (
                  <motion.div className="appDropdown appCreateDropdown" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
                    {createItems.map((item) => (
                      <Link href={item.href} key={item.href} onClick={() => setCreateOpen(false)}>
                        <strong>{item.title}</strong>
                        <span>{item.detail}</span>
                      </Link>
                    ))}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <div className="appMenuAnchor">
              <button className="appIconButton" type="button" onClick={() => setNotifyOpen((value) => !value)} aria-label="Notificacoes">◌</button>
              <AnimatePresence>
                {notifyOpen ? (
                  <motion.div className="appDropdown appNotifyDropdown" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
                    <strong>Notificacoes</strong>
                    {notifications.map((item) => <p key={item}>{item}</p>)}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <div className="appMenuAnchor">
              <button className="appUserButton" type="button" onClick={() => setUserOpen((value) => !value)} aria-label="Menu do usuario">
                {getInitials(user)}
              </button>
              <AnimatePresence>
                {userOpen ? (
                  <motion.div className="appDropdown appUserDropdown" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
                    <strong>{user?.name || 'Criador POPIPLUG'}</strong>
                    <span>{user?.email || 'conta conectada'}</span>
                    <Link href="/app/profile" onClick={() => setUserOpen(false)}>Perfil</Link>
                    <Link href="/app/settings" onClick={() => setUserOpen(false)}>Configuracoes</Link>
                    <Link href="/app/vip" onClick={() => setUserOpen(false)}>Assinatura VIP</Link>
                    <button type="button" onClick={logout}>Sair</button>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="appContent">{children}</main>
      </div>
    </div>
  );
}











