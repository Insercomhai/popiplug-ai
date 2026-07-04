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

const socialProviders = [
  ['google', 'Google', 'G', 'googleLogo'],
  ['facebook', 'Facebook', 'f', 'facebookLogo'],
  ['apple', 'Apple', 'Apple', 'appleLogo'],
  ['github', 'GitHub', 'GH', 'githubLogo'],
  ['microsoft', 'Microsoft', 'MS', 'githubLogo']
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

export default function AuthPage({ initialMode = 'login' }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [mode, setMode] = useState(initialMode);
  const [showEmail, setShowEmail] = useState(initialMode !== 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [token, setToken] = useState('');
  const [status, setStatus] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const isRegister = mode === 'register';
  const isRecover = mode === 'recover';
  const isVerify = mode === 'verify';
  const isCredentialMode = mode === 'login' || mode === 'register';
  const slide = slides[activeSlide];

  useEffect(() => {
    if (window.localStorage.getItem('popiplug_token') && isCredentialMode) {
      window.location.href = getRedirectPath();
      return undefined;
    }

    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token');
    const urlEmail = params.get('email');
    if (urlToken) setToken(urlToken);
    if (urlEmail) setEmail(urlEmail);

    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 5200);

    return () => window.clearInterval(timer);
  }, [isCredentialMode]);

  function openEmailForm(nextMode = mode) {
    setMode(nextMode);
    setShowEmail(true);
    setStatus('');
  }

  async function handleSocial(provider, label) {
    setStatus('');
    setIsLoading(true);

    try {
      const response = await fetch(`${appConfig.apiUrl}/api/auth/oauth/${provider}`, { method: 'POST' });
      const data = await response.json().catch(() => ({}));

      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl;
        return;
      }

      throw new Error(data.message || `${label} ainda nao esta configurado.`);
    } catch (error) {
      setShowEmail(true);
      setStatus(error.message || `${label} esta preparado. Configure as credenciais OAuth para ativar.`);
    } finally {
      setIsLoading(false);
    }
  }

  async function submitAuth(event) {
    event.preventDefault();
    setStatus('');
    setIsLoading(true);

    try {
      if (isRecover) {
        const response = await fetch(`${appConfig.apiUrl}/api/auth/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || data.error || 'Nao foi possivel solicitar recuperacao.');
        setStatus(data.message || 'Verifique seu e-mail para recuperar a senha.');
        return;
      }

      if (isVerify) {
        const response = await fetch(`${appConfig.apiUrl}/api/auth/verify-email`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || data.error || 'Nao foi possivel verificar o e-mail.');
        setStatus(data.message || 'E-mail verificado. Voce ja pode entrar.');
        return;
      }

      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const payload = isRegister ? { name, email, password, rememberMe } : { email, password, rememberMe };
      const response = await fetch(`${appConfig.apiUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Nao foi possivel autenticar agora.');
      }

      if (data.accessToken || data.token) {
        localStorage.setItem('popiplug_token', data.accessToken || data.token);
      }

      if (data.refreshToken) {
        localStorage.setItem('popiplug_refresh_token', data.refreshToken);
      }

      if (data.user) {
        localStorage.setItem('popiplug_user', JSON.stringify(data.user));
      }

      window.location.href = getRedirectPath();
    } catch (error) {
      setStatus(error.message || 'Nao foi possivel autenticar agora.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className={styles.authPage}>
      <section className={styles.authModal} aria-label="Autenticacao POPIPLUG AI">
        <div className={styles.loginPanel}>
          <Link className={styles.brandMark} href="/" aria-label="Voltar para POPIPLUG AI">
            <Image src="/brand/popiplug-logo-adjusted.jpeg" alt="POPIPLUG AI" width={72} height={72} priority />
          </Link>

          <div className={styles.titleBlock}>
            <h1>{isRecover ? 'Recuperar senha' : isVerify ? 'Verificar e-mail' : 'Bem-vindo ao POPIPLUG AI'}</h1>
            <p>{isRecover ? 'Informe o e-mail da conta para receber instrucoes.' : isVerify ? 'Cole o token recebido por e-mail para validar sua conta.' : 'Faca Login ou Cadastre-se para Continuar'}</p>
          </div>

          <div className={styles.modeSwitch} role="tablist" aria-label="Escolha login ou cadastro">
            <button className={mode === 'login' ? styles.activeMode : ''} type="button" onClick={() => openEmailForm('login')}>Login</button>
            <button className={mode === 'register' ? styles.activeMode : ''} type="button" onClick={() => openEmailForm('register')}>Cadastrar</button>
          </div>

          {isCredentialMode ? (
            <div className={styles.socialStack}>
              {socialProviders.map(([provider, label, mark, className]) => (
                <button type="button" onClick={() => handleSocial(provider, label)} key={provider} disabled={isLoading}>
                  <span className={styles[className]}>{mark}</span>
                  Continuar com {label}
                </button>
              ))}
            </div>
          ) : null}

          <div className={styles.authLinksRow}>
            <button className={styles.moreLogin} type="button" onClick={() => setShowEmail((value) => !value)}>
              {isCredentialMode ? 'Mais opcoes de login' : 'Formulario'} <span>{showEmail ? 'v' : '>'}</span>
            </button>
            <button className={styles.inlineAuthLink} type="button" onClick={() => openEmailForm('recover')}>Esqueci a senha</button>
            <button className={styles.inlineAuthLink} type="button" onClick={() => openEmailForm('verify')}>Verificar e-mail</button>
          </div>

          {showEmail ? (
            <form className={styles.emailForm} onSubmit={submitAuth}>
              {isRegister ? (
                <label>
                  Nome
                  <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Seu nome" autoComplete="name" />
                </label>
              ) : null}

              {!isVerify ? (
                <label>
                  E-mail
                  <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="name@email.com" autoComplete="email" required />
                </label>
              ) : null}

              {isVerify ? (
                <label>
                  Token de verificacao
                  <input value={token} onChange={(event) => setToken(event.target.value)} placeholder="Cole o token recebido" required />
                </label>
              ) : null}

              {isCredentialMode ? (
                <>
                  <label>
                    Palavra-passe
                    <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="Digite sua senha" autoComplete={isRegister ? 'new-password' : 'current-password'} required />
                  </label>
                  <label className={styles.rememberRow}>
                    <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
                    Lembrar-me
                  </label>
                </>
              ) : null}

              <button className={styles.submitButton} type="submit" disabled={isLoading}>
                {isLoading ? 'Processando...' : isRecover ? 'Enviar recuperacao' : isVerify ? 'Verificar e-mail' : isRegister ? 'Criar conta gratis' : 'Conecte-se'}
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
