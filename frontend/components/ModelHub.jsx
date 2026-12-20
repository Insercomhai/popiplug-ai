'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiDelete, apiGet, apiPost } from '../lib/api';
import ModelShowcaseCard, { Media } from './ModelShowcaseCard';
import {
  normalizeRegistryModel,
  readTheme,
  registryCategories,
  registryProviders,
  registrySeed,
  showcaseMedia
} from '../lib/modelShowcase';

function fmtList(value) {
  return Array.isArray(value) && value.length ? value.join(', ') : 'Not set';
}

function Metric({ label, value }) {
  return <div className="modelHubMetric"><span>{label}</span><strong>{value || 'Not set'}</strong></div>;
}

/** Catálogo local no formato da API — usado quando /api/models não responde. */
function seedData() {
  return {
    models: registrySeed(),
    categories: registryCategories(),
    providers: registryProviders()
  };
}

const STATUS_LABEL = { active: 'ATIVO', planned: 'EM BREVE', draft: 'RASCUNHO' };

/** Registro da API (ou seed) -> campos que o card de vitrine consome. */
function toShowcase(model) {
  const item = normalizeRegistryModel(model);
  return {
    name: item.name,
    description: item.description || 'Registry metadata is ready for this model.',
    family: item.category?.name || 'Model',
    quality: STATUS_LABEL[item.status] || String(item.status || '').toUpperCase(),
    status: item.status,
    cost: `${item.creditsCost || 0} cr`,
    credits: item.creditsCost || 0,
    routes: item.routes,
    provider: item.provider?.name || 'Provider pending',
    theme: item.theme,
    runs: '—',
    likes: '—',
    meta: [item.contextWindow, item.maxResolution].filter((v) => v && v !== '—'),
    placeholder: item.placeholder
  };
}

function ModelCard({ model }) {
  const item = normalizeRegistryModel(model);
  return <ModelShowcaseCard model={toShowcase(model)} href={`/models/${item.slug}`} />;
}

export function ModelDirectory() {
  const [data, setData] = useState({ models: [], categories: [], providers: [] });
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [error, setError] = useState('');

  async function load() {
    try {
      const [models, categories, providers] = await Promise.all([
        apiGet('/api/models'),
        apiGet('/api/models/categories'),
        apiGet('/api/models/providers')
      ]);
      const list = models.models || [];
      if (!list.length) {
        // API respondeu sem registros: mantém a ligação e mostra o catálogo local.
        setData(seedData());
        return;
      }
      setData({ models: list, categories: categories.categories || [], providers: providers.providers || [] });
    } catch (err) {
      // API indisponível: a chamada continua a ser feita, mas a tela
      // nunca fica vazia — entra o catálogo local.
      setError(`API indisponível (${err.message}) — a exibir o catálogo local.`);
      setData(seedData());
    }
  }

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return data.models.filter((model) => {
      const matchesCategory = category === 'all' || model.category?.slug === category;
      const haystack = [model.name, model.description, model.provider?.name, model.category?.name, ...(model.tags || [])].join(' ').toLowerCase();
      return matchesCategory && (!term || haystack.includes(term));
    });
  }, [category, data.models, query]);

  return <main className="modelHubPage">
    <section className="modelHubHero">
      <span>AI Model Hub</span>
      <h1>Centralized model registry</h1>
      <p>Browse every provider, model, category, version, capability, parameter and pricing record prepared for PopiPlug AI.</p>
      <div>
        <Metric label="Models" value={data.models.length} />
        <Metric label="Providers" value={data.providers.length} />
        <Metric label="Categories" value={data.categories.length} />
      </div>
    </section>
    <section className="modelHubToolbar">
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search models, providers, tags" />
      <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Model category">
        <option value="all">All categories</option>
        {data.categories.map((item) => <option key={item.slug || item.id} value={item.slug}>{item.name}</option>)}
      </select>
    </section>
    {error ? <p className="modelHubError">{error}</p> : null}
    <section className="modelHubGrid">{filtered.map((model) => <ModelCard key={model.id} model={model} />)}</section>
  </main>;
}

export function ModelDetail({ slug }) {
  const [model, setModel] = useState(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    let alive = true;

    const localFallback = () => {
      if (!alive) return;
      const local = registrySeed().find((item) => item.slug === slug);
      if (local) {
        setNote('API indisponível — a exibir o registo local.');
        setModel(local);
      } else {
        setNote('Modelo não encontrado no catálogo local.');
      }
    };

    // A ligação à API mantém-se; o catálogo local entra só se ela falhar.
    apiGet(`/api/models/${slug}`)
      .then((data) => {
        if (!alive) return;
        if (data && data.model) setModel(data.model);
        else localFallback();
      })
      .catch(localFallback);

    return () => { alive = false; };
  }, [slug]);

  if (!model) {
    return <main className="modelHubPage">
      <p className="modelHubError">{note || 'Loading model registry record...'}</p>
    </main>;
  }

  const item = normalizeRegistryModel(model);
  const theme = readTheme(item.theme);
  const media = showcaseMedia(item);
  const family = item.category?.name || 'Model';

  return <main className="modelHubPage">
    {note ? <p className="modelHubError">{note}</p> : null}

    <section
      className="mx-auto mb-7 w-full max-w-[1180px] overflow-hidden rounded-2xl border"
      style={{ borderColor: `rgba(${theme.glow},.45)`, background: '#131720', boxShadow: `0 30px 60px -40px rgba(${theme.glow},.9)` }}
    >
      <div className="relative aspect-[21/9] w-full overflow-hidden bg-[#0E1118] sm:aspect-[21/8]">
        <Media media={media} theme={theme} className="absolute inset-0 h-full w-full object-cover" />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: `linear-gradient(140deg, rgba(${theme.glow},.55), transparent 55%)`, mixBlendMode: 'soft-light' }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.10) 30%, rgba(0,0,0,.90) 100%)' }}
        />
        <span
          className="absolute left-4 top-4 rounded-full px-2.5 py-1 text-[11px] font-black tracking-wider"
          style={{ background: theme.accent, color: '#0b0d12' }}
        >
          {family}
        </span>
        <span className="absolute right-4 top-4 rounded-full border border-white/25 bg-black/45 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
          {item.status}
        </span>
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 p-4 sm:p-6">
          <span
            className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/25"
            style={{ boxShadow: `0 0 22px rgba(${theme.glow},.85)` }}
          >
            <Media media={media} theme={theme} className="h-full w-full object-cover" />
          </span>
          <span className="min-w-0 flex-1">
            <strong className="block truncate text-xl font-black text-white sm:text-3xl">{item.name}</strong>
            <span className="block truncate text-xs text-white/65 sm:text-sm">
              {item.provider?.name || 'Provider pending'} · {item.versions?.[0]?.version || 'v1'}
            </span>
          </span>
        </div>
      </div>
    </section>

    <section className="modelDetailHero">
      <a href="/models">Models</a>
      <span>{item.provider?.name || 'Provider pending'} · {family}</span>
      <h1>{item.name}</h1>
      <p>{item.description || 'Registry metadata is ready for this model.'}</p>
      <div>
        <Metric label="Status" value={item.status} />
        <Metric label="Credits" value={item.creditsCost} />
        <Metric label="Context" value={item.contextWindow} />
        <Metric label="Resolution" value={item.maxResolution} />
      </div>
    </section>
    <section className="modelDetailGrid">
      <article><h2>Capabilities</h2><p>{fmtList((item.capabilities || []).map((entry) => entry.name))}</p></article>
      <article><h2>Languages</h2><p>{fmtList(item.languages)}</p></article>
      <article><h2>Versions</h2><p>{fmtList((item.versions || []).map((entry) => entry.version))}</p></article>
      <article><h2>Pricing</h2><p>{fmtList((item.pricing || []).map((entry) => `${entry.creditsCost} credits/${entry.unit}`))}</p></article>
      <article><h2>Parameters</h2><p>{fmtList((item.parameters || []).map((entry) => entry.name))}</p></article>
      <article><h2>Links</h2><p>{item.documentationUrl ? <a href={item.documentationUrl}>Documentation</a> : 'Documentation pending'} {item.homepageUrl ? <a href={item.homepageUrl}>Homepage</a> : null}</p></article>
    </section>
  </main>;
}

function AdminTable({ rows, columns, onDelete }) {
  return <div className="adminTable">
    {rows.map((row) => <div className="adminRow" key={row.id}>
      {columns.map((column) => <div key={column.key}><strong>{column.label}</strong><span>{column.render ? column.render(row) : row[column.key]}</span></div>)}
      {onDelete ? <button type="button" onClick={() => onDelete(row.id)}>Delete</button> : null}
    </div>)}
  </div>;
}

export function ModelRegistryAdmin({ section }) {
  const [models, setModels] = useState([]);
  const [providers, setProviders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ status: 'draft', creditsCost: 0 });
  const [error, setError] = useState('');

  async function load() {
    const [modelData, providerData, categoryData] = await Promise.all([
      apiGet('/api/models'),
      apiGet('/api/models/providers'),
      apiGet('/api/models/categories')
    ]);
    setModels(modelData.models || []);
    setProviders(providerData.providers || []);
    setCategories(categoryData.categories || []);
  }

  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  async function save() {
    try {
      setError('');
      if (section === 'providers') await apiPost('/api/models/providers', form);
      if (section === 'categories') await apiPost('/api/models/categories', form);
      if (section === 'models') await apiPost('/api/models', form);
      setForm({ status: 'draft', creditsCost: 0 });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    if (section === 'providers') await apiDelete(`/api/models/providers/${id}`);
    if (section === 'categories') await apiDelete(`/api/models/categories/${id}`);
    if (section === 'models') await apiDelete(`/api/models/${id}`);
    await load();
  }

  const rows = section === 'providers' ? providers : section === 'categories' ? categories : models;
  const title = section === 'providers' ? 'AI Providers' : section === 'categories' ? 'Model Categories' : 'AI Models';
  const columns = section === 'models'
    ? [{ key: 'name', label: 'Model' }, { key: 'provider', label: 'Provider', render: (row) => row.provider?.name }, { key: 'category', label: 'Category', render: (row) => row.category?.name }, { key: 'status', label: 'Status' }]
    : [{ key: 'name', label: 'Name' }, { key: 'code', label: 'Code' }, { key: 'slug', label: 'Slug' }, { key: 'status', label: 'Status' }];

  return <section className="adminPanel">
    <div className="adminHero"><div><span className="appEyebrow">AI Model Hub</span><h1>{title}</h1><p>Registry administration for providers, categories and model metadata. Routing is intentionally outside this mission.</p></div></div>
    <section className="adminTablePanel">
      <header><span className="adminBadge">Create</span><h2>New {title.slice(0, -1)}</h2></header>
      <div className="adminForm modelHubAdminForm">
        <input value={form.name || ''} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Name" />
        {section === 'providers' ? <input value={form.code || ''} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="Provider code" /> : null}
        {section === 'models' ? <>
          <select value={form.providerId || ''} onChange={(event) => setForm({ ...form, providerId: event.target.value })}><option value="">Provider</option>{providers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <select value={form.categoryId || ''} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}><option value="">Category</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <input value={form.creditsCost || 0} onChange={(event) => setForm({ ...form, creditsCost: Number(event.target.value) })} placeholder="Credits" type="number" />
        </> : null}
        <textarea value={form.description || ''} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Description" />
        <button type="button" onClick={save}>Save</button>
      </div>
      {error ? <p>{error}</p> : null}
    </section>
    <section className="adminTablePanel wide"><header><span className="adminBadge">Records</span><h2>{title}</h2></header><AdminTable rows={rows} columns={columns} onDelete={remove} /></section>
  </section>;
}
