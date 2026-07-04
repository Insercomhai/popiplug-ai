'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost } from '../lib/api';

const config = {
  webhooks: { title: 'Provider Webhooks', endpoint: '/api/admin/providers/webhooks', key: 'webhooks', columns: ['providerCode', 'providerEventId', 'eventType', 'status', 'createdAt'] },
  polling: { title: 'Provider Polling', endpoint: '/api/admin/providers/polling', key: 'attempts', columns: ['provider', 'providerJobId', 'status', 'attempt', 'createdAt'] },
  jobs: { title: 'Provider Jobs', endpoint: '/api/admin/providers/jobs', key: 'jobs', columns: ['provider', 'providerJobId', 'status', 'pollAttempts', 'updatedAt'] },
  errors: { title: 'Provider Errors', endpoint: '/api/admin/providers/errors', key: 'errors', columns: ['provider', 'providerJobId', 'code', 'message', 'createdAt'] }
};

function fmt(value) {
  if (value === null || value === undefined || value === '') return '-';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export default function ProviderAsyncAdmin({ section = 'webhooks' }) {
  const view = config[section] || config.webhooks;
  const [data, setData] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const rows = useMemo(() => data[view.key] || [], [data, view.key]);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setData(await apiGet(view.endpoint));
    } catch (err) {
      setError(err.message);
      setData({});
    } finally {
      setLoading(false);
    }
  }

  async function retry(row) {
    if (!row?.asyncJobId && !row?.id) return;
    await apiPost(`/api/admin/providers/jobs/${row.asyncJobId || row.id}/retry`, {});
    await load();
  }

  useEffect(() => { load(); }, [section]);

  return <section className="adminPanel">
    <div className="adminHero">
      <div><span className="appEyebrow">Provider Async</span><h1>{view.title}</h1><p>Provider-specific webhook, polling, job and error records for asynchronous AI execution.</p></div>
      <div className="adminHeroStats"><div><strong>{rows.length}</strong><span>Rows</span></div><div><strong>{error ? 'Blocked' : 'Live'}</strong><span>API</span></div><div><strong>{section}</strong><span>View</span></div></div>
    </div>
    {error ? <section className="adminTablePanel"><p>{error}</p></section> : null}
    {loading ? <section className="adminTablePanel"><p>Loading provider records...</p></section> : null}
    {!loading && !error ? <section className="adminTablePanel wide"><header><span className="adminBadge">Records</span><h2>{view.title}</h2></header>
      {!rows.length ? <p className="adminEmpty">No records returned by the API.</p> : <div className="adminTable">{rows.map((row, index) => <div className="adminRow" key={row.id || index}>{view.columns.map((column) => <div key={column}><strong>{column}</strong><span>{fmt(row[column])}</span></div>)}{section === 'jobs' || section === 'polling' ? <div><strong>Action</strong><button type="button" onClick={() => retry(row)}>Retry</button></div> : null}</div>)}</div>}
    </section> : null}
  </section>;
}
