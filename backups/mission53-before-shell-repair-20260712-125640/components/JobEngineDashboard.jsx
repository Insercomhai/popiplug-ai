'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost } from '../lib/api';

const endpoints = {
  jobs: '/api/admin/jobs',
  workers: '/api/admin/workers',
  queues: '/api/admin/queues',
  providers: '/api/admin/providers',
  'job-metrics': '/api/admin/job-metrics',
  failures: '/api/admin/failures',
  userJobs: '/api/jobs'
};

function rowsFrom(data) {
  if (!data) return [];
  for (const key of ['items', 'workers', 'metrics', 'failures', 'data']) if (Array.isArray(data[key])) return data[key];
  if (data.queue) return [data.queue];
  if (data.metrics && typeof data.metrics === 'object') return Object.entries(data.metrics).filter(([, value]) => typeof value !== 'object').map(([key, value]) => ({ id: key, name: key, status: value }));
  return [];
}

export default function JobEngineDashboard({ section = 'jobs', scope = 'admin' }) {
  const key = scope === 'user' ? 'userJobs' : section;
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const rows = useMemo(() => rowsFrom(data), [data]);
  async function load() {
    setError('');
    try { setData(await apiGet(endpoints[key] || endpoints.jobs)); } catch (err) { setError(err.message); }
  }
  async function action(kind, id) {
    if (!id) return;
    if (kind === 'cancel') await apiPost(`/api/jobs/${id}/cancel`, {});
    if (kind === 'retry') await apiPost(`/api/jobs/${id}/retry`, {});
    await load();
  }
  useEffect(() => { load(); }, [key]);
  return <section className="adminPanel">
    <div className="adminHero"><div><span className="appEyebrow">Job Engine</span><h1>{section}</h1><p>Distributed AI processing with queues, workers, events, retries, failures, credits and provider metrics.</p></div><div className="adminHeroStats"><div><strong>{rows.length}</strong><span>Rows</span></div><div><strong>Redis</strong><span>Queue</span></div><div><strong>SSE</strong><span>Realtime</span></div></div></div>
    {error ? <section className="adminTablePanel"><p>{error}</p></section> : null}
    <section className="adminTablePanel"><header><span className="adminBadge">{section}</span><h2>Records</h2></header><div className="adminTable">{rows.length ? rows.map((row) => <div className="adminRow" key={row.id || row.name || row.queue}><div><strong>{row.prompt || row.name || row.queue || row.type || row.id}</strong><span>{row.status || row.kind || row.provider || row.length}</span></div>{row.progress !== undefined ? <span>{row.progress}%</span> : null}{scope === 'user' && row.id ? <div><button type="button" onClick={() => action('cancel', row.id)}>Cancel</button><button type="button" onClick={() => action('retry', row.id)}>Retry</button></div> : null}</div>) : <p className="adminEmpty">No records yet.</p>}</div></section>
  </section>;
}
