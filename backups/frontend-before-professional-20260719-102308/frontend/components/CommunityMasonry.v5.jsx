'use client';

import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';

const fallbackCards = [
  ['Luz cinematica', 'image'],
  ['Avatar comercial', 'video'],
  ['Produto premium', 'image'],
  ['Campanha UGC', 'video'],
  ['Retrato fashion', 'image'],
  ['Cena futurista', 'video'],
  ['Thumbnail viral', 'image'],
  ['Modelo virtual', 'image']
];

function findOutputUrl(output) {
  if (!output) return '';
  if (typeof output === 'string') return output;
  if (Array.isArray(output)) return output.find((item) => typeof item === 'string') || '';
  if (typeof output === 'object') {
    return output.url || output.video || output.image || output.output || '';
  }
  return '';
}

function isVideoUrl(url) {
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url || '');
}

export default function CommunityMasonry({ compact = false }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let active = true;

    fetch('/api/models/predictions', { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('community_unavailable')))
      .then((data) => {
        if (!active) return;
        setItems(Array.isArray(data.predictions) ? data.predictions : []);
      })
      .catch(() => {
        if (active) setItems([]);
      });

    return () => {
      active = false;
    };
  }, []);

  const cards = useMemo(() => {
    if (!items.length) {
      return fallbackCards.map(([title, type], index) => ({
        id: `fallback-${title}`,
        title,
        type,
        url: '',
        model: ['Flux', 'Kling', 'Wan', 'Popiplug'][index % 4],
        tall: index % 3 === 0
      }));
    }

    return items.map((item, index) => {
      const url = item.asset?.url || findOutputUrl(item.output);
      const model = item.model || item.job?.type || 'Popiplug';
      return {
        id: item.id || item.predictionId || `prediction-${index}`,
        title: item.job?.prompt || item.input?.prompt || model,
        type: isVideoUrl(url) ? 'video' : 'image',
        url,
        model,
        tall: index % 4 === 1
      };
    });
  }, [items]);

  return (
    <section className={compact ? 'appMasonrySection compact' : 'appMasonrySection'}>
      <div className="appSectionHead">
        <div>
          <span>Comunidade</span>
          <h2>Criações recentes</h2>
        </div>
        <p>Imagens e vídeos gerados por usuários aparecem automaticamente quando as Predictions forem concluídas.</p>
      </div>

      <div className="appMasonry">
        {cards.map((card, index) => (
          <motion.article
            className={`appMasonryCard ${card.tall ? 'tall' : ''}`}
            key={card.id}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ delay: Math.min(index * 0.025, 0.25) }}
          >
            {card.url ? (
              card.type === 'video' ? (
                <video className="appGeneratedMedia" src={card.url} muted loop playsInline />
              ) : (
                <img className="appGeneratedMedia" src={card.url} alt={card.title} loading="lazy" />
              )
            ) : (
              <div className={`appFallbackArt art${index % 6}`}>
                <span />
                <span />
              </div>
            )}
            <div className="appMasonryOverlay">
              <strong>{card.title}</strong>
              <span>{card.model}</span>
              <button type="button">Criar parecido</button>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
