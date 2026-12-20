'use client';

import Image from 'next/image';
import Link from 'next/link';
import ProductsMegaMenu from './ProductsMegaMenu';
import { appConfig } from '../lib/config';
import { useGlobalChrome } from './GlobalChromeContext';

const createMenu = [
  { label: 'Criar imagem', href: appConfig.imageUrl, icon: 'brush' },
  { label: 'Fazer Videos', href: appConfig.videoUrl, icon: 'play', badge: 'New' },
  { label: 'Modo Agente IA', href: `${appConfig.studioUrl}/agents`, icon: 'agent' },
  { label: 'Criar musica', href: `${appConfig.studioUrl}/audio/music`, icon: 'music' },
  { label: 'Publicacao', href: `${appConfig.studioUrl}/post`, icon: 'post' },
  { section: 'Ferramentas profissionais' },
  { label: 'Criacao de Historia', href: `${appConfig.studioUrl}/story`, icon: 'story' },
  {
    label: 'Nova aplicacao de IA',
    href: `${appConfig.marketplaceUrl}/ai-apps`,
    icon: 'app',
    submenu: [
      { label: 'Criar atraves do ComfyUI', href: `${appConfig.studioUrl}/comfyui/create` },
      { label: 'Criar atraves do PopiPlug Flow', href: `${appConfig.studioUrl}/flow/create` }
    ]
  },
  {
    label: 'Modelo',
    href: `${appConfig.studioUrl}/models`,
    icon: 'model',
    submenu: [
      { label: 'Treinamento', href: `${appConfig.studioUrl}/models/training` },
      { label: 'Carregar', href: `${appConfig.studioUrl}/models/upload` },
      { label: 'Importacao rapida', href: `${appConfig.studioUrl}/models/import` }
    ]
  },
  {
    label: 'Criar nova personagem de IA',
    href: `${appConfig.studioUrl}/characters/new`,
    icon: 'character',
    submenu: [
      { label: 'Modo Avancado', description: 'Personalize o personagem profundamente e edite sua persona livremente', href: `${appConfig.studioUrl}/characters/advanced` },
      { label: 'Criacao rapida', description: 'IA gera personagem, basta carregar uma imagem', href: `${appConfig.studioUrl}/characters/quick` }
    ]
  },
  {
    label: 'ComfyUI',
    href: `${appConfig.studioUrl}/comfyui`,
    icon: 'nodes',
    badge: 'FREE',
    submenu: [
      { label: 'Criar', href: `${appConfig.studioUrl}/comfyui/create` },
      { label: 'Carregar', href: `${appConfig.studioUrl}/comfyui/upload` }
    ]
  },
  {
    label: 'Audio de IA',
    href: `${appConfig.studioUrl}/audio`,
    icon: 'wave',
    submenu: [
      { label: 'Criar', href: `${appConfig.studioUrl}/audio/create` },
      { label: 'Treinamento', href: `${appConfig.studioUrl}/audio/training` }
    ]
  }
];

function CreateIcon({ type }) {
  return <span className={`createMenuIcon createIcon-${type || 'default'}`} aria-hidden="true" />;
}

function CreateMenuItem({ item }) {
  if (item.section) {
    return <div className="createMenuSection">{item.section}</div>;
  }

  const content = (
    <>
      <CreateIcon type={item.icon} />
      <span className="createMenuText">
        <span>{item.label}</span>
        {item.description ? <small>{item.description}</small> : null}
      </span>
      {item.badge ? <em className={item.badge === 'FREE' ? 'isFree' : undefined}>{item.badge}</em> : null}
      {item.submenu ? <b aria-hidden="true">›</b> : null}
    </>
  );

  return (
    <div className={`createMenuRow${item.submenu ? ' hasSubmenu' : ''}`}>
      <Link className="createMenuLink" href={item.href}>{content}</Link>
      {item.submenu ? (
        <div className="createSubmenu" role="menu">
          {item.submenu.map((sub) => (
            <Link key={sub.href} href={sub.href} className="createSubmenuLink">
              <span>{sub.label}</span>
              {sub.description ? <small>{sub.description}</small> : null}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default function SiteHeader() {
  const { suppressLocalHeader } = useGlobalChrome();

  if (suppressLocalHeader) return null;

  return (
    <>
      <div className="promoTop">
        <span>KLING 3.0 x WAN 2.7, Ate 89% de Desconto!</span>
        <Link className="promoCart" href="https://plans.popiplug.com" aria-label="Ver promocao">
          <Image src="/brand/popiplug-cart-ai.jpeg" alt="" width={36} height={36} />
        </Link>
        <button type="button" aria-label="Fechar promocao">x</button>
      </div>

      <header className="siteHeader">
        <Link className="headerLogo" href={appConfig.siteUrl} aria-label="POPIPLUG AI inicio">
          <Image src="/brand/popiplug-logo-adjusted.jpeg" alt="POPIPLUG AI" width={70} height={70} priority />
        </Link>

        <nav className="headerNav" aria-label="Navegacao principal">
          <ProductsMegaMenu />
          <Link className="navLink" href={`${appConfig.appUrl}/pt-pt/effects`}>Efeitos</Link>
          <Link className="navLink" href={`${appConfig.appUrl}/models`}>Modelos</Link>
          <Link className="navLink" href={appConfig.docsUrl}>Recursos</Link>
          <Link className="navLink" href={appConfig.galleryUrl}>Comunidade</Link>
        </nav>

        <form className="headerSearch" action={appConfig.galleryUrl} role="search">
          <select aria-label="Tipo de busca" defaultValue="all">
            <option value="all">Tudo</option>
            <option value="video">Video</option>
            <option value="image">Imagem</option>
            <option value="avatar">Avatar</option>
          </select>
          <input name="q" type="search" placeholder="Buscar" aria-label="Buscar no POPIPLUG AI" />
        </form>

        <div className="headerActions">
          <div className="createDropdown">
            <button className="createBtn" type="button" aria-haspopup="menu" aria-expanded="false">
              <span>Criar</span>
              <i aria-hidden="true">⌄</i>
            </button>
            <div className="createMenuPanel" role="menu">
              {createMenu.map((item, index) => (
                <CreateMenuItem key={item.label || item.section || index} item={item} />
              ))}
            </div>
          </div>
          <Link className="cartImageBtn" href="https://plans.popiplug.com" aria-label="Carrinho de creditos">
            <Image src="/brand/popiplug-cart-ai.jpeg" alt="" width={40} height={40} />
          </Link>
          <select className="languageSelect" aria-label="Selecionar idioma" defaultValue="pt">
            <option value="pt">PT</option>
            <option value="en">EN</option>
            <option value="es">ES</option>
            <option value="fr">FR</option>
          </select>
          <Link className="loginBtn" href={appConfig.authUrl}>Login</Link>
        </div>
      </header>
    </>
  );
}

