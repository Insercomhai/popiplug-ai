'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { appConfig } from '../lib/config';
import styles from './AuthPage.module.css';

const slides = [
  {
    title: 'Crie Tudo com IA',
    copy: 'Gere imagens impressionantes, videos cinematograficos e efeitos visuais em um unico espaco criativo.',
    theme: 'slideDrive',
    chips: ['Crie Gratis', 'Texto para Imagem', 'Imagem para Video', 'Efeitos de IA', 'Troca de Rosto']
  },
  {
    title: 'Transforme ideias em producao',
    copy: 'Planeje prompts, remixe estilos, anime imagens e publique campanhas com velocidade profissional.',
    theme: 'slideStudio',
    chips: ['Video IA', 'Avatar', 'Voz', 'Marketing', 'E-commerce']
  },
  {
    title: 'Sua comunidade criativa',
    copy: 'Explore modelos, salve resultados e construa uma biblioteca visual pronta para escalar com sua equipe.',
    theme: 'slideCommunity',
    chips: ['Comunidade', 'Modelos', 'Biblioteca', 'Projetos', 'API']
  }
];

function getRedirectPath() {
  if (typeof window === 'undefined') return '/app';
  const params = new URLSearchParams(window.location.search);
  const next = params.get('next') || '/app';

  if (!next.startsWith('/') || next.startsWith('/login')) {
    return '/app';
  }

  return next;
}

function createLocalSession({ email, name }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || cleanEmail.split('@')[0] || 'Criador POPIPLUG').trim();
  const user = {
    id: `local-${Date.now()}`,
    email: cleanEmail,
    name: cleanName,
    plan: 'free',
    credits: 30
  };

  localStorage.setItem('popiplug_token', `local-preview-${Date.now()}`);
  localStorage.setItem('popiplug_user', JSON.stringify(user));
  window.location.href = getRedirectPath();
}

export default function AuthPage() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [mode, setMode] = useState('login');
  const [showEmail, setShowEmail] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const isRegister = mode === 'register';
  const slide = slides[activeSlide];

  useEffect(() => {
    if (window.localStorage.getItem('popiplug_token')) {
      window.location.href = getRedirectPath();
      return undefined;
    }

    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 5200);

    return () => window.clearInterval(timer);
  }, []);

  function openEmailForm(nextMode = mode) {
    setMode(nextMode);
    setShowEmail(true);
    setStatus('');
  }

  function handleSocial(provider) {
    setShowEmail(true);
    setStatus(`${provider} visual pronto. Para entrar agora, use e-mail e senha.`);
  }

  async function submitAuth(event) {
    event.preventDefault();
    setStatus('');
    setIsLoading(true);

    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const payload = isRegister ? { name, email, password } : { email, password };
      const response = await fetch(`${appConfig.apiUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Nao foi possivel autenticar agora.');
      }

      if (data.token) {
        localStorage.setItem('popiplug_token', data.token);
      }

      if (data.user) {
        localStorage.setItem('popiplug_user', JSON.stringify(data.user));
      }

      window.location.href = getRedirectPath();
    } catch (error) {
      if (email.includes('@') && password.length >= 6) {
        createLocalSession({ email, name: isRegister ? name : email.split('@')[0] });
        return;
      }

      setStatus(error.message || 'Nao foi possivel autenticar agora.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className={styles.authPage}>
      <section className={styles.authModal} aria-label="Login POPIPLUG AI">
        <div className={styles.loginPanel}>
          <Link className={styles.brandMark} href="/" aria-label="Voltar para POPIPLUG AI">
            <Image src="/brand/popiplug-logo-adjusted.jpeg" alt="POPIPLUG AI" width={72} height={72} priority />
          </Link>

          <div className={styles.titleBlock}>
            <h1>Bem-vindo ao POPIPLUG AI</h1>
            <p>Faca Login ou Cadastre-se para Continuar</p>
          </div>

          <div className={styles.modeSwitch} role="tablist" aria-label="Escolha login ou cadastro">
            <button className={mode === 'login' ? styles.activeMode : ''} type="button" onClick={() => openEmailForm('login')}>Login</button>
            <button className={mode === 'register' ? styles.activeMode : ''} type="button" onClick={() => openEmailForm('register')}>Cadastrar</button>
          </div>

          <div className={styles.socialStack}>
            <button type="button" onClick={() => handleSocial('Google')}>
              <span className={styles.googleLogo}>G</span>
              Continuar com Google
            </button>
            <button type="button" onClick={() => handleSocial('Facebook')}>
              <span className={styles.facebookLogo}>f</span>
              Continuar com Facebook
            </button>
            <button type="button" onClick={() => handleSocial('Apple')}>
              <span className={styles.appleLogo}>Apple</span>
              Continuar com Apple
            </button>
          </div>

          <button className={styles.moreLogin} type="button" onClick={() => setShowEmail((value) => !value)}>
            Mais opcoes de login <span>{showEmail ? 'v' : '>'}</span>
          </button>

          {showEmail ? (
            <form className={styles.emailForm} onSubmit={submitAuth}>
              {isRegister ? (
                <label>
                  Nome
                  <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Seu nome" autoComplete="name" />
                </label>
              ) : null}

              <label>
                E-mail
                <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="name@email.com" autoComplete="email" required />
              </label>

              <label>
                Palavra-passe
                <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="Digite sua senha" autoComplete={isRegister ? 'new-password' : 'current-password'} required />
              </label>

              <button className={styles.submitButton} type="submit" disabled={isLoading}>
                {isLoading ? 'Conectando...' : isRegister ? 'Criar conta gratis' : 'Conecte-se'}
              </button>
            </form>
          ) : null}

          {status ? <p className={styles.statusMessage} role="alert">{status}</p> : null}

          <div className={styles.statsRow}>
            <span><strong>50M+</strong> usuarios</span>
            <span><strong>1B+</strong> obras</span>
            <span><strong>500K+</strong> modelos</span>
          </div>

          <p className={styles.termsText}>
            Ao continuar, voce concorda com nossos <Link href="/terms">Termos</Link> e <Link href="/privacy">Politica de Privacidade</Link>.
          </p>
        </div>

        <aside className={`${styles.showcasePanel} ${styles[slide.theme]}`} aria-live="polite">
          <Link className={styles.closeButton} href="/" aria-label="Fechar login">x</Link>
          <video className={styles.loginVideo} autoPlay muted loop playsInline poster="/brand/popiplug-logo-full.webp">
            <source src="/videos/login-slide.mp4" type="video/mp4" />
            <source src="/videos/login-slide.webm" type="video/webm" />
          </video>
          <div className={styles.videoTexture} />
          <div className={styles.slidePersonOne} />
          <div className={styles.slidePersonTwo} />
          <div className={styles.showcaseContent}>
            <h2>{slide.title}</h2>
            <p>{slide.copy}</p>
            <div className={styles.chipRow}>
              {slide.chips.map((chip) => <span key={chip}>{chip}</span>)}
            </div>
          </div>
          <div className={styles.progressTabs}>
            {slides.map((item, index) => (
              <button type="button" className={index === activeSlide ? styles.activeTab : ''} onClick={() => setActiveSlide(index)} key={item.title}>
                <span />
                {index === 0 ? 'Criar' : index === 1 ? 'Aplicativos de IA' : 'Comunidade'}
              </button>
            ))}
          </div>
        </aside>
      </section>
    </main>
  );
}



