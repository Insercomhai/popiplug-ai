'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost } from '../lib/api';

const sections = {
  overview: ['/api/developer/apps', 'Developer overview'],
  apps: ['/api/developer/apps', 'Apps'],
  'api-keys': ['/api/developer/api-keys', 'API keys'],
  usage: ['/api/developer/usage', 'Usage'],
  logs: ['/api/developer/logs', 'Logs'],
  webhooks: ['/api/developer/webhooks', 'Webhooks'],
  billing: ['/api/developer/usage', 'API billing'],
  playground: ['/api/developer/api-keys', 'Playground'],
  docs: [null, 'Documentation']
};

function flatten(input) {
  if (!input) return [];
  const arrays = ['apps', 'keys', 'usage', 'requests', 'billing', 'logs', 'webhooks'];
  for (const key of arrays) if (Array.isArray(input[key])) return input[key];
  return [];
}

export default function DeveloperPortal({ section = 'overview' }) {
  const active = sections[section] ? section : 'overview';
  const [data, setData] = useState(null);
  const [createdKey, setCreatedKey] = useState(null);
  const [error, setError] = useState('');
  const rows = useMemo(() => flatten(data), [data]);

  async function load() {
    setError('');
    setCreatedKey(null);
    try {
      const endpoint = sections[active][0];
      setData(endpoint ? await apiGet(endpoint) : null);
    } catch (err) {
      setError(err.message);
    }
  }

  async function createKey() {
    const result = await apiPost('/api/developer/api-keys', { name: 'Developer key', scopes: ['images:write', 'models:read', 'jobs:read'] });
    setCreatedKey(result.key);
    await load();
  }

  async function createApp() {
    await apiPost('/api/developer/apps', { name: 'PopiPlug Integration', website: 'https://example.com' });
    await load();
  }

  async function createWebhook() {
    await apiPost('/api/developer/webhooks', { url: 'https://example.com/popiplug/webhook', events: ['job.completed', 'job.failed'] });
    await load();
  }

  useEffect(() => { load(); }, [active]);

  return <section className="adminPanel">
    <div className="adminHero"><div><span className="appEyebrow">Developers</span><h1>{sections[active][1]}</h1><p>Build external apps with API keys, versioned APIs, webhooks, usage logs, billing and SDKs.</p></div><div className="adminHeroStats"><div><strong>{rows.length}</strong><span>Records</span></div><div><strong>v1</strong><span>API</span></div><div><strong>Secure</strong><span>Keys</span></div></div></div>
    <div className="adminTabs">{Object.keys(sections).map((item) => <a className={item === active ? 'isActive' : ''} href={item === 'overview' ? '/developers' : `/developers/${item}`} key={item}>{item}</a>)}</div>
    {error ? <section className="adminTablePanel"><p>{error}</p></section> : null}
    {active === 'docs' ? <section className="adminTablePanel"><header><span className="adminBadge">REST</span><h2>API documentation</h2></header><pre><code>{`POST /api/v1/images/generations\nGET /api/v1/models\nGET /api/v1/jobs/:id\n\nAuthorization: Bearer pp_test_xxx\n\nimport { PopiPlugAI } from "@popiplug/sdk";\nconst client = new PopiPlugAI({ apiKey: process.env.POPIPLUG_API_KEY });`}</code></pre></section> : null}
    {active === 'playground' ? <section className="adminTablePanel"><header><span className="adminBadge">Playground</span><h2>Example request</h2></header><pre><code>{`curl -X POST https://api.popiplug.com/api/v1/images/generations \\\n  -H "Authorization: Bearer $POPIPLUG_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"prompt":"cinematic futuristic city","model":"flux"}'`}</code></pre></section> : null}
    <div className="adminActions">{active === 'apps' || active === 'overview' ? <button type="button" onClick={createApp}>Create app</button> : null}{active === 'api-keys' ? <button type="button" onClick={createKey}>Create API key</button> : null}{active === 'webhooks' ? <button type="button" onClick={createWebhook}>Create webhook</button> : null}</div>
    {createdKey ? <section className="adminTablePanel"><header><span className="adminBadge">One-time key</span><h2>Store now</h2></header><code>{createdKey}</code></section> : null}
    {active !== 'docs' && active !== 'playground' ? <section className="adminTablePanel"><header><span className="adminBadge">Data</span><h2>{sections[active][1]}</h2></header><div className="adminTable">{rows.length ? rows.map((row, index) => <div className="adminRow" key={row.id || index}><div><strong>{row.name || row.endpoint || row.url || row.requestId || row.id}</strong><span>{row.maskedKey || row.status || row.level || row.createdAt || 'ready'}</span></div></div>) : <p className="adminEmpty">No records yet.</p>}</div></section> : null}
  </section>;
}
