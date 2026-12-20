'use client';

import { useEffect, useRef } from 'react';
import homeHtml from '../lib/popiplugHomeHtml';

/* Home reconstruida a partir de C:\app\popiplug-ai\index.popiplug.html (14/11/2026).
   - O markup e o CSS de producao foram extraidos do snapshot SSR.
   - As URLs do CDN foram reescritas para /_ref-assets (DNS PopiPlug inacessivel).
   - O header proprio foi removido: o SiteHeader do GlobalShell assume esse papel.
   - O bundle Nuxt nao existe offline, por isso a interatividade minima
     (carrosseis, tabs, acordeoes) e re-implementada aqui. */

const SELECT_TRACK = '.carousel-track, .cards-wrapper, [class*="track"]';

export default function ReferenceHome() {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const onClick = (event) => {
      const target = event.target.closest('button, a, [role="tab"]');
      if (!target || !root.contains(target)) return;

      // --- carrosseis: setas percorrem o track vizinho ---
      const isArrow = target.matches('.carousel-arrow, .scroll-btn');
      if (isArrow) {
        const wrap = target.closest('.d-carousel-wrap, .cards-wrapper, section, div');
        const track = wrap && wrap.querySelector(SELECT_TRACK);
        if (track) {
          const step = Math.max(240, track.clientWidth * 0.8);
          const dir = target.classList.contains('carousel-arrow--prev') ||
                      target.classList.contains('scroll-btn-box-left') ||
                      target.className.includes('--prev') ||
                      target.className.includes('-left') ? -1 : 1;
          track.scrollBy({ left: dir * step, behavior: 'smooth' });
        }
        event.preventDefault();
        return;
      }

      // --- tabs: marcam o activo dentro do proprio grupo ---
      const tab = target.closest('[role="tab"], .tab-item, .section-header .tab-item');
      if (tab && tab.parentElement) {
        const group = tab.parentElement;
        [...group.children].forEach((child) => {
          child.classList.remove('is-active');
          child.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('is-active');
        tab.setAttribute('aria-selected', 'true');
      }
    };

    // --- depoimentos: carrossel vertical infinito ---
    // O markup traz em cada coluna um conjunto de cards duplicado; a animacao
    // "scroll-up" traduz por --scroll-height, logo basta medir metade do
    // conteudo (+ o gap que a separa do repetido) para costurar sem emenda.
    const setupReviews = () => {
      root.querySelectorAll('.column-content').forEach((col) => {
        const cards = [...col.children];
        if (cards.length < 2) return;
        const half = Math.floor(cards.length / 2);
        const gap = parseFloat(getComputedStyle(col).rowGap) || 0;
        let height = 0;
        for (let i = 0; i < half; i += 1) height += cards[i].offsetHeight;
        height += half * gap;
        if (!height) return;
        col.style.setProperty('--scroll-height', `${height}px`);
        // velocidade constante (~42 px/s) em vez de duracao fixa
        col.style.setProperty('--scroll-duration', `${Math.max(18, height / 42)}s`);
      });
    };

    // as imagens dos avatares alteram a altura dos cards
    root.querySelectorAll('.review-avatar').forEach((img) => {
      if (!img.complete) img.addEventListener('load', setupReviews, { once: true });
    });
    setupReviews();
    const onResize = () => setupReviews();
    window.addEventListener('resize', onResize);

    root.addEventListener('click', onClick);
    return () => {
      root.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div
      className="ppRef"
      ref={rootRef}
      dangerouslySetInnerHTML={{ __html: homeHtml }}
    />
  );
}
