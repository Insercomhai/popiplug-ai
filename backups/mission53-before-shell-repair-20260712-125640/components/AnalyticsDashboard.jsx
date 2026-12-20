'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost } from '../lib/api';

const endpoints = {
  overview: '/api/analytics/overview',
  users: '/api/analytics/users',
  revenue: '/api/analytics/revenue',
  credits: '/api/analytics/credits',
  ai: '/api/analytics/ai-usage',
  marketplace: '/api/analytics/marketplace',
  community: '/api/analytics/community',
  performance: '/api/analytics/performance',
  errors: '/api/analytics/errors',
  health: '/api/analytics/health'
};

function flatten(input, prefix = '') {
  const rows = [];
  for (const [key, value] of Object.entries(input || {})) {
    const label = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) rows.push(...flatten(value, label));
    else if (!Array.isArray(value)) rows.push([label, value]);
  }
  return rows.slice(0, 60);
}

function valueText(value) {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'number') return value.toLocaleString('en-US');
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

export default function AnalyticsDashboard({ section = 'overview' }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const active = endpoints[section] ? section : 'overview';
  const rows = useMemo(() => flatten(data), [data]);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setData(await apiGet(endpoints[active]));
    } catch (err) {
      setError(err.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  async function snapshot() {
    await apiPost('/api/analytics/health/snapshot', { public: false });
    await load();
  }

  useEffect(() => { load(); }, [active]);

  return <section className="adminPanel">
    <div className="adminHero">
      <div><span className="appEyebrow">Analytics</span><h1>{active.replace('-', ' ')}</h1><p>Privacy-safe platform metrics for usage, revenue, AI jobs, marketplace, community, performance and health.</p></div>
      <div className="adminHeroStats"><div><strong>{rows.length}</strong><span>Metrics</span></div><div><strong>{error ? 'Blocked' : 'Live'}</strong><span>API</span></div><div><strong>Admin</strong><span>Access</span></div></div>
    </div>
    <div className="adminTabs">{Object.keys(endpoints).map((item) => <button className={item === active ? 'isActive' : ''} type="button" key={item} onClick={() => { window.location.href = item === 'overview' ? '/admin/analytics' : `/admin/analytics/${item}`; }}>{item}</button>)}</div>
    {active === 'health' ? <div className="adminActions"><button type="button" onClick={snapshot}>Create health snapshot</button></div> : null}
    {loading ? <section className="adminTablePanel"><p>Loading analytics...</p></section> : null}
    {error ? <section className="adminTablePanel"><p>{error}</p></section> : null}
    {!loading && !error ? <section className="adminTablePanel"><header><span className="adminBadge">Metrics</span><h2>Current window</h2></header><div className="adminTable">{rows.map(([key, value]) => <div className="adminRow" key={key}><div><strong>{key}</strong><span>{valueText(value)}</span></div></div>)}</div></section> : null}
  </section>;
}
