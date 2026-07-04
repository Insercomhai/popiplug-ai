'use client';

import { useEffect, useState } from 'react';
import { apiGet, apiPost } from '../lib/api';

export function MarketplaceDetail({ id }) {
  const [item, setItem] = useState(null);
  const [status, setStatus] = useState('Carregando item...');
  useEffect(() => { apiGet(`/api/marketplace/items/${id}`).then((data) => { setItem(data.item); setStatus(''); }).catch((error) => setStatus(error.message)); }, [id]);
  async function action(path, ok) { try { await apiPost(`/api/marketplace/items/${item.id}/${path}`, {}); setStatus(ok); } catch (error) { setStatus(error.message); } }
  if (!item) return <section className="marketplaceHub"><p className="appPanelStatus">{status}</p></section>;
  return <section className="marketplaceHub"><div className="marketplaceHero"><div><span className="appEyebrow">{item.category?.name || item.type}</span><h1>{item.title}</h1><p>{item.description || item.summary}</p></div><strong>{item.priceCredits ? `${item.priceCredits} creditos` : 'Free'}</strong></div><div className="marketplaceResultActions"><button type="button" onClick={() => action('purchase', 'Compra concluida.')}>Comprar</button><button type="button" onClick={() => action('download', 'Download registrado.')}>Download</button><button type="button" onClick={() => action('favorite', 'Favorito salvo.')}>Favoritar</button></div><section className="creditPanel"><h2>Versoes</h2>{(item.versions || []).map((v) => <p key={v.id}>{v.version} · {v.notes || 'Sem notas'}</p>)}</section><section className="creditPanel"><h2>Avaliacoes</h2>{(item.reviews || []).map((r) => <p key={r.id}>{r.rating}/5 · {r.body || r.title}</p>)}</section>{status ? <p className="appPanelStatus">{status}</p> : null}</section>;
}

export function MarketplaceCreate() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ title: '', summary: '', description: '', type: 'Prompt', categorySlug: 'image-prompts', priceCredits: 0, tags: '' });
  const [status, setStatus] = useState('');
  useEffect(() => { apiGet('/api/marketplace/categories').then((data) => setCategories(data.categories || [])).catch(() => null); }, []);
  async function submit(event) { event.preventDefault(); setStatus('Enviando para revisao...'); try { const body = { ...form, priceCredits: Number(form.priceCredits || 0), tags: form.tags.split(',').map((x) => x.trim()).filter(Boolean), files: [] }; const data = await apiPost('/api/marketplace/items', body); setStatus(`Item criado: ${data.item.title}`); } catch (error) { setStatus(error.message); } }
  return <form className="appSettingsPanel" onSubmit={submit}><span className="appEyebrow">Marketplace</span><h1>Publicar item</h1><label>Titulo<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label><label>Categoria<select value={form.categorySlug} onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label><label>Tipo<input value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} /></label><label>Preco em creditos<input type="number" value={form.priceCredits} onChange={(e) => setForm({ ...form, priceCredits: e.target.value })} /></label><label>Resumo<input value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></label><label>Descricao<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label><label>Tags<input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="prompt, ads, video" /></label><button type="submit">Enviar para revisao</button>{status ? <p className="appPanelStatus">{status}</p> : null}</form>;
}

export function MarketplaceListPage({ mode }) {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('Carregando...');
  const path = mode === 'purchases' ? '/api/marketplace/my-purchases' : '/api/marketplace/my-items';
  useEffect(() => { apiGet(path).then((data) => { setRows(data.purchases || data.items || []); setStatus(''); }).catch((error) => setStatus(error.message)); }, [path]);
  return <section className="marketplaceHub"><div className="marketplaceHero"><div><span className="appEyebrow">Marketplace</span><h1>{mode === 'purchases' ? 'Minhas compras' : 'Meus itens'}</h1></div></div><div className="creditPanel">{rows.map((row) => <div className="financeRow" key={row.id}><div><strong>{row.item?.title || row.title}</strong><span>{row.status}</span></div><strong>{row.priceCredits || row.item?.priceCredits || 0} creditos</strong></div>)}{status ? <p>{status}</p> : null}</div></section>;
}

export function MarketplaceAdmin({ mode = 'items' }) {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('Carregando admin marketplace...');
  const path = mode === 'reports' ? '/api/marketplace/admin/reports' : mode === 'reviews' ? '/api/marketplace/admin/reviews' : '/api/marketplace/admin/items';
  useEffect(() => { apiGet(path).then((data) => { setRows(data.items || data.reports || data.reviews || []); setStatus(''); }).catch((error) => setStatus(error.message)); }, [path]);
  async function moderate(id, action) { try { await apiPost(`/api/marketplace/admin/items/${id}/moderate`, { action }); setStatus(`${action} aplicado.`); } catch (error) { setStatus(error.message); } }
  return <section className="adminPanel"><div className="adminHero"><div><span className="appEyebrow">Admin</span><h1>Marketplace Admin</h1><p>Revisao, reports, vendas e downloads.</p></div></div><section className="adminTablePanel"><div className="adminTable">{rows.map((row) => <div className="adminRow" key={row.id}><div><strong>{row.title || row.item?.title || row.reason}</strong><span>{row.status}</span></div>{row.title ? <><button type="button" onClick={() => moderate(row.id, 'approve')}>Aprovar</button><button type="button" onClick={() => moderate(row.id, 'reject')}>Rejeitar</button><button type="button" onClick={() => moderate(row.id, 'remove')}>Remover</button></> : null}</div>)}</div>{status ? <p className="appPanelStatus">{status}</p> : null}</section></section>;
}