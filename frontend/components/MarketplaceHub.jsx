'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import LazySection from './LazySection';
import { apiGet, apiPost } from '../lib/api';

const fallbackItems = [
  { id: 'sample-prompt', title: 'Social Ads Prompt Pack', type: 'Image Prompts', priceCredits: 0, summary: 'Prompts para campanhas sociais.', category: { name: 'Image Prompts' }, owner: { name: 'PopiPlug' }, tags: ['ads', 'social'] },
  { id: 'sample-workflow', title: 'Product Launch Workflow', type: 'Workflows', priceCredits: 40, summary: 'Workflow completo para lancamento de produto.', category: { name: 'Workflows' }, owner: { name: 'Studio' }, tags: ['produto'] }
];

export default function MarketplaceHub({ publicMode = false }) {
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('trending');
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState('Carregando marketplace...');

  function load() {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (query) params.set('q', query);
    if (sort) params.set('sort', sort);
    apiGet(`/api/marketplace/items?${params.toString()}`).then((data) => {
      setItems(data.items || []);
      setStatus('Marketplace atualizado.');
    }).catch((error) => {
      setItems(fallbackItems);
      setStatus(error.message || 'API indisponivel. Exibindo exemplos locais.');
    });
    apiGet('/api/marketplace/categories').then((data) => setCategories(data.categories || [])).catch(() => null);
  }

  useEffect(() => { load(); }, [category, sort]);

  const filteredItems = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return items;
    return items.filter((item) => [item.title, item.summary, item.type, item.owner?.name, item.category?.name, ...(item.tags || [])].join(' ').toLowerCase().includes(term));
  }, [items, query]);

  async function purchase(item) {
    setStatus('Processando compra...');
    try {
      const data = await apiPost(`/api/marketplace/items/${item.id}/purchase`, {});
      setStatus(data.duplicate ? 'Item ja estava na sua biblioteca.' : 'Compra concluida e acesso liberado.');
    } catch (error) { setStatus(error.message || 'Nao foi possivel comprar.'); }
  }

  async function favorite(item) {
    try { await apiPost(`/api/marketplace/items/${item.id}/favorite`, {}); setStatus('Favorito salvo.'); } catch (error) { setStatus(error.message); }
  }

  return (
    <section className={publicMode ? 'marketplaceHub public' : 'marketplaceHub'}>
      <div className="marketplaceHero">
        <div>
          <span className="appEyebrow">Marketplace</span>
          <h1>Marketplace PopiPlug AI</h1>
          <p>Prompts, templates, LoRAs, checkpoints, styles, workflows, avatares, voz, musica e presets de video com compra por creditos.</p>
        </div>
        <div className="marketplaceHeroActions">
          <Link href="/marketplace/create">Publicar</Link>
          <Link href="/marketplace/purchases">Compras</Link>
          <Link href="/marketplace/my-items">Meus itens</Link>
        </div>
      </div>

      <div className="marketplaceToolbar">
        <input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => event.key === 'Enter' ? load() : null} placeholder="Buscar prompts, LoRAs, workflows..." />
        <select value={sort} onChange={(event) => setSort(event.target.value)}><option value="trending">Trending</option><option value="newest">Mais recentes</option><option value="price">Menor preco</option></select>
        <div>
          <button className={!category ? 'isActive' : ''} type="button" onClick={() => setCategory('')}>Todos</button>
          {categories.map((item) => <button className={item.slug === category ? 'isActive' : ''} type="button" key={item.slug} onClick={() => setCategory(item.slug)}>{item.name}</button>)}
        </div>
      </div>
      <p className="appPanelStatus">{status}</p>

      <LazySection className="marketplaceGrid" minHeight={520}>
        {filteredItems.map((item) => (
          <article className="marketplaceCard" key={item.id}>
            <Link href={`/marketplace/${item.slug || item.id}`} className={`marketplaceThumb ${String(item.type || '').toLowerCase().replaceAll(' ', '-')}`}><span>{item.category?.name || item.type}</span></Link>
            <div>
              <span className="marketplaceBadge">{item.priceCredits > 0 ? `${item.priceCredits} creditos` : 'Free'}</span>
              <h2>{item.title}</h2>
              <p>{item.summary || item.description}</p>
            </div>
            <div className="marketplaceMeta"><span>{item.owner?.name || item.owner?.email || 'Creator'}</span><span>{(item.tags || []).join(' / ')}</span></div>
            <div className="marketplaceResultActions"><button type="button" onClick={() => purchase(item)}>{item.priceCredits > 0 ? 'Comprar' : 'Obter'}</button><button type="button" onClick={() => favorite(item)}>Favoritar</button></div>
          </article>
        ))}
      </LazySection>
    </section>
  );
}