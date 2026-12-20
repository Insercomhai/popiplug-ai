'use client';

import Link from 'next/link';
import { useState } from 'react';

/* Pagina de servico generica usada pelas 76 rotas em falta.
   Regra de design: o PROMPT tem de ficar visivel sem scroll (hero compacto)
   e os CARDs vao sempre por baixo, em formato retrato (aspect-ratio 3:4). */

const TONES = {
  violet: ['#a855f7', '#5b21b6'],
  blue: ['#60a5fa', '#1d4ed8'],
  magenta: ['#f472b6', '#be185d'],
  amber: ['#fbbf24', '#b45309'],
  emerald: ['#34d399', '#047857'],
  indigo: ['#818cf8', '#4338ca'],
  crimson: ['#fb7185', '#b91c1c'],
  gold: ['#fde047', '#a16207'],
  cyan: ['#67e8f9', '#0e7490'],
  gray: ['#cbd5e1', '#475569']
};

export function cardStyle(tone) {
  const [a, b] = TONES[tone] || TONES.violet;
  return { '--sp-card-bg': `linear-gradient(158deg, ${a} 0%, ${b} 62%, #141416 100%)` };
}

export function initial(name) {
  const clean = String(name || '?').replace(/[^A-Za-z0-9]/g, '');
  return (clean[0] || '?').toUpperCase();
}

function PromptBox({ label, text }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      try { document.execCommand('copy'); } catch { /* sem fallback */ }
      document.body.removeChild(el);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="spPrompt">
      <div className="spPromptHead">
        <span>{label}</span>
        <button
          type="button"
          className={`spBtn spBtnGhost${copied ? ' isDone' : ''}`}
          onClick={copy}
        >
          {copied ? 'Copiado ✓' : 'Copiar'}
        </button>
      </div>
      <p className="spPromptText">{text}</p>
      <div className="spPromptActions">
        <Link className="spBtn spBtnPrimary" href="/login">Comecar agora</Link>
        <Link className="spBtn spBtnGhost" href="/plans">Ver planos e creditos</Link>
      </div>
    </div>
  );
}

export default function ServicePromptPage({
  tag,
  title,
  description,
  prompt,
  promptLabel = 'Prompt pronto a usar',
  crumb,
  cardsTitle = 'Continue explorando',
  cardsSubtitle,
  cards = [],
  note
}) {
  return (
    <main className="spPage">
      <header className="spHero">
        {crumb?.length ? (
          <nav className="spCrumb" aria-label="Navegacao">
            {crumb.map((item, i) => (
              <span key={item.href + item.label} style={{ display: 'contents' }}>
                {i > 0 && <i>/</i>}
                {item.href
                  ? <Link href={item.href}>{item.label}</Link>
                  : <b>{item.label}</b>}
              </span>
            ))}
          </nav>
        ) : null}

        <span className="spTag">{tag}</span>
        <h1>{title}</h1>
        {description ? <p className="spLead">{description}</p> : null}

        {prompt ? <PromptBox label={promptLabel} text={prompt} /> : null}
      </header>

      {cards.length > 0 && (
        <section className="spSection">
          <div className="spSectionHead">
            <h2>{cardsTitle}</h2>
            {cardsSubtitle ? <p>{cardsSubtitle}</p> : null}
          </div>

          <div className="spGrid">
            {cards.map((card) => {
              const body = (
                <>
                  <div className="spCardMedia" style={card.image ? undefined : cardStyle(card.tone)}>
                    {card.badge ? <span className="spBadge">{card.badge}</span> : null}
                    {card.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        className="spCardImg"
                        src={card.image}
                        alt={card.title}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <span className="spMonogram">{card.monogram || initial(card.title)}</span>
                    )}
                  </div>
                  <div className="spCardBody">
                    <h3>{card.title}</h3>
                    {card.description ? <p>{card.description}</p> : null}
                    <div className="spCardFoot">
                      <span>{card.meta || card.category || ''}</span>
                      <em>Abrir &rarr;</em>
                    </div>
                  </div>
                </>
              );

              return card.href ? (
                <Link className="spCard" href={card.href} key={card.key || card.title + (card.href || '')}>
                  {body}
                </Link>
              ) : (
                <article className="spCard" key={card.key || card.title}>
                  {body}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {note ? (
        <p className="spNote">
          {/* eslint-disable-next-line react/no-unescaped-entities */}
          {note}
        </p>
      ) : null}
    </main>
  );
}
