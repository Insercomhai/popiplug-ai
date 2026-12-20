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
  { href: '/app/models', label: 'Apps IA', icon: '📦' },
  { href: '/app/community', label: 'Comunidade', icon: '🌎' },
  { href: '/app/vip', label: 'VIP', icon: '💎' },
  { href: '/app/profile', label: 'Perfil', icon: '👤' },
  { href: '/app/settings', label: 'Configurações', icon: '⚙️' }
];

const createItems = [
  { href: '/app/image', title: 'Criar imagem', detail: 'Texto para imagem, imagem para imagem e produto.' },
  { href: '/app/video', title: 'Criar video', detail: 'Image-to-video, text-to-video e movimento cinematico.' },
  { href: '/app/avatar', title: 'Criar avatar', detail: 'Talking avatar, streaming e apresentador IA.' },
  { href: '/app/models', title: 'Explorar modelos', detail: 'Flux, Kling, Wan, Veo e modelos futuros.' }
];

const publicPreviewPaths = ['/app', '/app/image'];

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
      placeholder="Pesquisar modelos, vídeos, imagens..."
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


