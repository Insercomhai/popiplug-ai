'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost, apiPut } from '../lib/api';

const sections = [
  ['overview', 'Overview', '/api/admin/overview'],
  ['users', 'Users', '/api/admin/users'],
  ['payments', 'Payments', '/api/admin/payments'],
  ['subscriptions', 'Subscriptions', '/api/admin/subscriptions'],
  ['credits', 'Credits', '/api/admin/credits'],
  ['ai-providers', 'AI Providers', '/api/admin/ai/providers'],
  ['models', 'Models', '/api/admin/ai/models'],
  ['marketplace', 'Marketplace', '/api/admin/marketplace/items'],
  ['community', 'Community', '/api/admin/community/posts'],
  ['reports', 'Reports', '/api/admin/reports'],
  ['logs', 'Logs', '/api/admin/logs'],
  ['audit', 'Audit', '/api/admin/audit'],
  ['analytics', 'Analytics', '/api/admin/analytics'],
  ['health', 'Health', '/api/admin/health'],
  ['settings', 'Settings', '/api/admin/settings']
];

const labels = Object.fromEntries(sections.map(([id, label]) => [id, label]));
const endpoints = Object.fromEntries(sections.map(([id, , endpoint]) => [id, endpoint]));

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.wallets)) return value.wallets;
  if (Array.isArray(value?.providers)) return value.providers;
  if (Array.isArray(value?.models)) return value.models;
  if (Array.isArray(value?.settings)) return value.settings;
  if (Array.isArray(value?.systemLogs)) return value.systemLogs;
  return [];
}

function fmt(value) {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'number') return value.toLocaleString('en-US');
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

function Status({ value }) {
  return <span className={`adminStatus ${String(value || 'active').toLowerCase().replaceAll(' ', '-')}`}>{fmt(value || 'active')}</span>;
}

function MetricGrid({ data }) {
  const overview = data?.overview || data?.analytics || data || {};
  const metrics = [
    ['Users', overview.users],
    ['Active users', overview.activeUsers],
    ['Revenue cents', overview.revenue],
    ['Credits sold', overview.creditsSold],
    ['Credits used', overview.creditsUsed],
    ['AI jobs', overview.jobs],
    ['Failed jobs', overview.failedJobs],
    ['Reports', overview.reports]
  ];
  return <div className="adminGrid">{metrics.map(([label, value]) => <section className="adminCard" key={label}><span className="adminBadge">{label}</span><strong>{fmt(value || 0)}</strong><p>Live value from admin API.</p></section>)}</div>;
}

function Table({ rows, columns }) {
  if (!rows.length) return <p className="adminEmpty">No records returned by the API.</p>;
  return <div className="adminTable">{rows.map((row, index) => <div className="adminRow" key={row.id || row.key || index}>{columns.map((column) => <div key={column.key}><strong>{column.label}</strong><span>{fmt(column.render ? column.render(row) : row[column.key])}</span></div>)}</div>)}</div>;
}

function Actions({ section, rows, onRefresh }) {
  const [busy, setBusy] = useState(false);
  const first = rows[0];
  async function run(action) {
    if (!first?.id) return;
    setBusy(true);
    try {
      if (action === 'ban') await apiPost(`/api/admin/users/${first.id}/ban`, { reason: 'Manual admin action' });
      if (action === 'unban') await apiPost(`/api/admin/users/${first.id}/unban`, {});
      if (action === 'approve') await apiPost(`/api/admin/marketplace/items/${first.id}/approve`, {});
      if (action === 'reject') await apiPost(`/api/admin/marketplace/items/${first.id}/reject`, { reason: 'Rejected by admin review' });
      if (action === 'resolve') await apiPost(`/api/admin/reports/${first.id}/resolve`, { resolution: 'Resolved by admin' });
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }
  if (!['users', 'marketplace', 'reports'].includes(section) || !first) return null;
  return <div className="adminActions">{section === 'users' ? <><button disabled={busy} type="button" onClick={() => run('ban')}>Ban first user</button><button disabled={busy} type="button" onClick={() => run('unban')}>Unban first user</button></> : null}{section === 'marketplace' ? <><button disabled={busy} type="button" onClick={() => run('approve')}>Approve first item</button><button disabled={busy} type="button" onClick={() => run('reject')}>Reject first item</button></> : null}{section === 'reports' ? <button disabled={busy} type="button" onClick={() => run('resolve')}>Resolve first report</button> : null}</div>;
}

function SettingsEditor({ onRefresh }) {
  const [key, setKey] = useState('platform.maintenance');
  const [value, setValue] = useState('{"enabled":false}');
  const [error, setError] = useState('');
  async function save() {
    try {
      setError('');
      await apiPut('/api/admin/settings', { key, value: JSON.parse(value), public: false });
      await onRefresh();
    } catch (err) {
      setError(err.message);
    }
  }
  return <div className="adminForm"><input value={key} onChange={(event) => setKey(event.target.value)} aria-label="Setting key" /><textarea value={value} onChange={(event) => setValue(event.target.value)} aria-label="Setting JSON" /><button type="button" onClick={save}>Save setting</button>{error ? <p>{error}</p> : null}</div>;
}

function columnsFor(section) {
  if (section === 'users') return [{ key: 'email', label: 'Email' }, { key: 'name', label: 'Name' }, { key: 'plan', label: 'Plan' }, { key: 'credits', label: 'Credits' }, { key: 'lockedUntil', label: 'Locked' }];
  if (section === 'payments') return [{ key: 'provider', label: 'Provider' }, { key: 'status', label: 'Status' }, { key: 'amount', label: 'Amount' }, { key: 'credits', label: 'Credits' }];
  if (section === 'subscriptions') return [{ key: 'provider', label: 'Provider' }, { key: 'status', label: 'Status' }, { key: 'providerSubscriptionId', label: 'Provider ID' }];
  if (section === 'credits') return [{ key: 'user', label: 'User', render: (row) => row.user?.email }, { key: 'balance', label: 'Balance' }, { key: 'reserved', label: 'Reserved' }];
  if (section === 'ai-providers') return [{ key: 'id', label: 'Provider' }, { key: 'category', label: 'Category' }, { key: 'enabled', label: 'Enabled' }, { key: 'priority', label: 'Priority' }];
  if (section === 'models') return [{ key: 'id', label: 'Model' }, { key: 'providerId', label: 'Provider' }, { key: 'category', label: 'Category' }, { key: 'enabled', label: 'Enabled' }];
  if (section === 'marketplace') return [{ key: 'title', label: 'Title' }, { key: 'status', label: 'Status' }, { key: 'priceCredits', label: 'Credits' }, { key: 'featured', label: 'Featured' }];
  if (section === 'reports') return [{ key: 'source', label: 'Source' }, { key: 'reason', label: 'Reason' }, { key: 'status', label: 'Status' }];
  if (section === 'settings') return [{ key: 'key', label: 'Key' }, { key: 'public', label: 'Public' }, { key: 'updatedAt', label: 'Updated' }];
  if (section === 'logs') return [{ key: 'level', label: 'Level' }, { key: 'source', label: 'Source' }, { key: 'message', label: 'Message' }, { key: 'createdAt', label: 'Created' }];
  if (section === 'audit') return [{ key: 'actionType', label: 'Action' }, { key: 'targetType', label: 'Target' }, { key: 'targetId', label: 'ID' }, { key: 'createdAt', label: 'Created' }];
  return [{ key: 'id', label: 'ID' }, { key: 'status', label: 'Status' }, { key: 'createdAt', label: 'Created' }];
}

export default function AdminWorkspace({ initialSection = 'overview', userId = null }) {
  const normalized = initialSection === 'stats' ? 'analytics' : initialSection === 'moderation' ? 'reports' : initialSection === 'ai' ? 'ai-providers' : initialSection;
  const [section, setSection] = useState(normalized);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const rows = useMemo(() => asArray(data), [data]);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const endpoint = userId ? `/api/admin/users/${userId}` : endpoints[section] || endpoints.overview;
      setData(await apiGet(endpoint));
    } catch (err) {
      setError(err.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [section, userId]);

  return <section className="adminPanel">
    <div className="adminHero">
      <div><span className="appEyebrow">Admin</span><h1>{userId ? 'User Detail' : labels[section] || 'Admin'}</h1><p>Protected operational console for PopiPlug AI. All sensitive actions go through RBAC and audit logging.</p></div>
      <div className="adminHeroStats"><div><strong>{data?.admin?.role || 'admin'}</strong><span>Role</span></div><div><strong>{rows.length}</strong><span>Rows</span></div><div><strong>{error ? 'Blocked' : 'Live'}</strong><span>API</span></div></div>
    </div>
    {!userId ? <div className="adminTabs">{sections.map(([id, label]) => <button className={section === id ? 'isActive' : ''} type="button" key={id} onClick={() => setSection(id)}>{label}</button>)}</div> : null}
    {error ? <section className="adminTablePanel"><Status value="Access blocked" /><p>{error}</p></section> : null}
    {loading ? <section className="adminTablePanel"><p>Loading admin data...</p></section> : null}
    {!loading && !error && ['overview', 'analytics', 'health'].includes(section) && !userId ? <MetricGrid data={data} /> : null}
    {!loading && !error && section === 'settings' ? <SettingsEditor onRefresh={load} /> : null}
    {!loading && !error && !['overview', 'analytics', 'health'].includes(section) ? <section className="adminTablePanel"><header><span className="adminBadge">{labels[section] || 'Records'}</span><h2>Records</h2></header><Actions section={section} rows={rows} onRefresh={load} /><Table rows={userId ? [data?.user].filter(Boolean) : rows} columns={columnsFor(section)} /></section> : null}
  </section>;
}
