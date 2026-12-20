'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiDelete, apiGet, apiPost } from '../lib/api';

function fmtList(value) {
  return Array.isArray(value) && value.length ? value.join(', ') : 'Not set';
}

function Metric({ label, value }) {
  return <div className="modelHubMetric"><span>{label}</span><strong>{value || 'Not set'}</strong></div>;
}

function ModelCard({ model }) {
  const provider = model.provider?.name || 'Provider pending';
  const category = model.category?.name || 'Uncategorized';
  return <a className="modelHubCard" href={`/models/${model.slug}`}>
    <div className="modelHubThumb">{model.thumbnailUrl ? <img src={model.thumbnailUrl} alt="" /> : <span>{model.name?.slice(0, 2).toUpperCase()}</span>}</div>
    <div>
      <span className="modelHubBadge">{category}</span>
      <h2>{model.name}</h2>
      <p>{model.description || 'Registry metadata is ready for this model.'}</p>
      <small>{provider} · {model.status} · {model.creditsCost || 0} credits</small>
    </div>
  </a>;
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
      setData({ models: models.models || [], categories: categories.categories || [], providers: providers.providers || [] });
    } catch (err) {
      setError(err.message);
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
  const [error, setError] = useState('');

  useEffect(() => {
    apiGet(`/api/models/${slug}`).then((data) => setModel(data.model)).catch((err) => setError(err.message));
  }, [slug]);

  if (error) return <main className="modelHubPage"><p className="modelHubError">{error}</p></main>;
  if (!model) return <main className="modelHubPage"><p>Loading model registry record...</p></main>;

  return <main className="modelHubPage">
    <section className="modelDetailHero">
      <a href="/models">Models</a>
      <span>{model.provider?.name || 'Provider pending'} · {model.category?.name || 'Category pending'}</span>
      <h1>{model.name}</h1>
      <p>{model.description || 'Registry metadata is ready for this model.'}</p>
      <div>
        <Metric label="Status" value={model.status} />
        <Metric label="Credits" value={model.creditsCost} />
        <Metric label="Context" value={model.contextWindow} />
        <Metric label="Resolution" value={model.maxResolution} />
      </div>
    </section>
    <section className="modelDetailGrid">
      <article><h2>Capabilities</h2><p>{fmtList((model.capabilities || []).map((item) => item.name))}</p></article>
      <article><h2>Languages</h2><p>{fmtList(model.languages)}</p></article>
      <article><h2>Versions</h2><p>{fmtList((model.versions || []).map((item) => item.version))}</p></article>
      <article><h2>Pricing</h2><p>{fmtList((model.pricing || []).map((item) => `${item.creditsCost} credits/${item.unit}`))}</p></article>
      <article><h2>Parameters</h2><p>{fmtList((model.parameters || []).map((item) => item.name))}</p></article>
      <article><h2>Links</h2><p>{model.documentationUrl ? <a href={model.documentationUrl}>Documentation</a> : 'Documentation pending'} {model.homepageUrl ? <a href={model.homepageUrl}>Homepage</a> : null}</p></article>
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
