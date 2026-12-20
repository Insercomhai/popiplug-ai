'use client';

import { useEffect, useState } from 'react';
import { apiGet, apiPost } from '../lib/api';

function Metric({ label, value }) {
  return <section className="adminCard"><span className="adminBadge">{label}</span><strong>{value}</strong><p>AI Router orchestration metric.</p></section>;
}

function HealthBar({ value }) {
  const percent = Math.round(Number(value || 0) * 100);
  return <div className="routerHealthBar"><span style={{ width: `${Math.max(0, Math.min(percent, 100))}%` }} /> <b>{percent}%</b></div>;
}

export default function RouterAdmin({ section = 'overview' }) {
  const [status, setStatus] = useState(null);
  const [providers, setProviders] = useState([]);
  const [models, setModels] = useState([]);
  const [testResult, setTestResult] = useState(null);
  const [form, setForm] = useState({ category: 'image', operation: 'text-to-image', optimizer: 'latency', dryRun: true });
  const [error, setError] = useState('');

  async function load() {
    const [statusData, providerData, modelData] = await Promise.all([
      apiGet('/api/router/status'),
      apiGet('/api/router/providers'),
      apiGet('/api/router/models')
    ]);
    setStatus(statusData);
    setProviders(providerData.providers || []);
    setModels(modelData.models || []);
  }

  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  async function runTest() {
    try {
      setError('');
      setTestResult(await apiPost('/api/router/test', { ...form, dryRun: form.dryRun !== false }));
    } catch (err) {
      setError(err.message);
    }
  }

  async function sync() {
    setTestResult(await apiPost('/api/router/sync', {}));
    await load();
  }

  const showHealth = section === 'health' || section === 'overview';
  const showProviders = section === 'providers' || section === 'overview';
  const showTesting = section === 'testing' || section === 'overview';

  return <section className="adminPanel">
    <div className="adminHero">
      <div><span className="appEyebrow">AI Router</span><h1>Router Orchestration</h1><p>Central control plane for provider selection, model selection, fallback, retry protection, health and optimization.</p></div>
      <div className="adminHeroStats"><div><strong>{status?.status || 'loading'}</strong><span>Status</span></div><div><strong>{providers.length}</strong><span>Providers</span></div><div><strong>{models.length}</strong><span>Models</span></div></div>
    </div>

    {error ? <section className="adminTablePanel"><p>{error}</p></section> : null}

    <div className="adminGrid">
      <Metric label="Provider count" value={status?.providers || 0} />
      <Metric label="Degraded" value={status?.degraded || 0} />
      <Metric label="Rate limiting" value={status?.security?.rateLimiting ? 'On' : 'Off'} />
      <Metric label="Retry protection" value={status?.security?.retryProtection ? 'On' : 'Off'} />
    </div>

    {showHealth ? <section className="adminTablePanel wide"><header><span className="adminBadge">Health</span><h2>Provider Health</h2></header><div className="adminTable">{providers.map((provider) => <div className="adminRow" key={provider.id}><div><strong>Provider</strong><span>{provider.name}</span></div><div><strong>Availability</strong><HealthBar value={provider.health?.availability} /></div><div><strong>Latency</strong><span>{provider.health?.latencyMs || 0} ms</span></div><div><strong>Error rate</strong><HealthBar value={1 - Number(provider.health?.errorRate || 0)} /></div><div><strong>Timeout rate</strong><span>{Math.round(Number(provider.health?.timeoutRate || 0) * 100)}%</span></div></div>)}</div></section> : null}

    {showProviders ? <section className="adminTablePanel wide"><header><span className="adminBadge">Providers</span><h2>Selection Order</h2><button type="button" onClick={sync}>Sync registry</button></header><div className="adminTable">{providers.map((provider) => <div className="adminRow" key={provider.id}><div><strong>ID</strong><span>{provider.id}</span></div><div><strong>Category</strong><span>{provider.category}</span></div><div><strong>Priority</strong><span>{provider.priority}</span></div><div><strong>Weight</strong><span>{provider.weight}</span></div><div><strong>Enabled</strong><span>{provider.enabled ? 'Yes' : 'No'}</span></div></div>)}</div></section> : null}

    {showTesting ? <section className="adminTablePanel wide"><header><span className="adminBadge">Testing</span><h2>Router Test</h2></header><div className="adminForm modelHubAdminForm"><input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Category" /><input value={form.operation} onChange={(event) => setForm({ ...form, operation: event.target.value })} placeholder="Operation" /><select value={form.optimizer} onChange={(event) => setForm({ ...form, optimizer: event.target.value })}><option value="latency">Latency optimizer</option><option value="cost">Cost optimizer</option><option value="priority">Priority only</option></select><label><input type="checkbox" checked={form.dryRun !== false} onChange={(event) => setForm({ ...form, dryRun: event.target.checked })} /> Dry run</label><button type="button" onClick={runTest}>Run router test</button></div>{testResult ? <pre className="routerTestResult"><code>{JSON.stringify(testResult, null, 2)}</code></pre> : null}</section> : null}
  </section>;
}
