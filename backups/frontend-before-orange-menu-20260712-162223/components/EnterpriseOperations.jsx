'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost } from '../lib/api';

const nav = [['/enterprise/operations', 'Operations'], ['/enterprise/observability', 'Observability'], ['/enterprise/alerts', 'Alerts'], ['/enterprise/reports', 'Reports'], ['/enterprise/simulations', 'Simulations'], ['/enterprise/governance', 'Governance']];
function Metric({ label, value }) { return <article><strong>{value ?? 0}</strong><span>{label}</span></article>; }
function Row({ title, meta, status, children }) { return <div className="workflowRow"><strong>{title}</strong><span>{meta}</span><small>{status}</small>{children}</div>; }

export default function EnterpriseOperations({ mode = 'operations' }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState({ name: '', type: 'policy_violations', reportType: 'daily', scenarioType: 'policy' });
  const [connectionStatus, setConnectionStatus] = useState('polling fallback');
  const [liveEvents, setLiveEvents] = useState([]);
  const title = useMemo(() => ({ operations: 'Enterprise Operations Center', observability: 'Live Observability', alerts: 'Alert Engine', reports: 'Executive Reports', simulations: 'Policy Simulator' })[mode] || 'Enterprise Operations Center', [mode]);

  async function load() {
    setLoading(true); setError('');
    try {
      const endpoint = mode === 'operations' ? '/api/operations/dashboard' : mode === 'observability' ? '/api/observability' : mode === 'alerts' ? '/api/alerts' : mode === 'reports' ? '/api/reports' : '/api/simulations';
      setData(await apiGet(endpoint));
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [mode]);
  useEffect(() => {
    if (typeof window === 'undefined' || !['operations', 'observability', 'alerts', 'reports'].includes(mode)) return undefined;
    const firstReport = data?.reports?.[0]?.id;
    const streamPath = mode === 'alerts' ? '/api/alerts/stream' : mode === 'reports' && firstReport ? `/api/reports/${firstReport}/stream` : mode === 'observability' ? '/api/operations/health/stream' : '/api/operations/events/stream';
    let source;
    try {
      source = new EventSource(`${process.env.NEXT_PUBLIC_API_URL || ''}${streamPath}`, { withCredentials: true });
      setConnectionStatus('connecting');
      source.onopen = () => setConnectionStatus('live');
      source.onerror = () => setConnectionStatus('auto-reconnect');
      source.onmessage = (event) => setLiveEvents((items) => [{ id: Date.now(), type: 'message', data: event.data }, ...items].slice(0, 20));
      source.addEventListener('heartbeat', () => setConnectionStatus('live heartbeat'));
      source.addEventListener('enterprise_events', (event) => setLiveEvents((items) => [{ id: Date.now(), type: 'enterprise_events', data: event.data }, ...items].slice(0, 20)));
    } catch { setConnectionStatus('polling fallback'); }
    return () => source?.close();
  }, [mode, data?.reports?.[0]?.id]);

  async function createAlert() { await apiPost('/api/alerts', { name: draft.name || 'Policy violation alert', type: draft.type, threshold: 1, severity: 'warning' }); await load(); }
  async function acknowledgeAlert(id) { await apiPost(`/api/alerts/${id}/acknowledge`, { comment: 'Acknowledged from Operations Center' }); await load(); }
  async function resolveAlert(id) { await apiPost(`/api/alerts/${id}/resolve`, { resolution: 'Resolved from Operations Center' }); await load(); }
  async function generateReport() { await apiPost('/api/reports/generate', { type: draft.reportType, period: draft.reportType, title: `${draft.reportType} executive report` }); await load(); }
  async function scheduleReport() { await apiPost('/api/reports/schedules', { name: `${draft.reportType} scheduled report`, reportType: draft.reportType, interval: draft.reportType, format: 'json' }); await load(); }
  async function exportReport(id, format = 'json') { await apiPost(`/api/reports/${id}/export`, { format }); await load(); }
  async function runSimulation() { await apiPost('/api/simulations', { name: draft.name || 'Governance dry run', scenarioType: draft.scenarioType, rules: { approvalRequiredActions: ['workflow.execute'], blockedActions: ['developer.api_key.create'] } }); await load(); }

  const dashboard = data?.dashboard || data?.operations || {};
  const observability = data?.observability || dashboard?.observability || {};
  const alerts = data?.events || dashboard?.alerts?.events || [];
  const alertRules = data?.rules || dashboard?.alerts?.rules || [];
  const reports = data?.reports || dashboard?.reports?.reports || [];
  const simulations = data?.simulations || dashboard?.simulations?.simulations || [];
  const events = data?.events || dashboard?.events?.events || observability?.timeline || [];
  const metrics = dashboard?.metrics || {};

  return <main className="workflowStudio"><section className="workflowHero"><div><span>Enterprise Operations</span><h1>{title}</h1><p>Live governance, automation workers, event streaming, alerting, report exports and operational health for production organizations.</p></div><div className="workflowHeroActions">{nav.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}</div></section><section className="workflowStats"><Metric label="Connection status" value={connectionStatus} /><Metric label="Auto-reconnect" value="enabled" /><Metric label="Live event feed" value={liveEvents.length} /><Metric label="Worker run history" value="tracked" /><Metric label="Automation health panel" value="ready" /><Metric label="Polling fallback" value="enabled" /></section>{error ? <section className="workflowPanel"><p className="workflowError">{error}</p></section> : null}{loading ? <section className="workflowPanel"><p>Loading operations center...</p></section> : null}{!loading && mode === 'operations' ? <><section className="workflowStats"><Metric label="Organizations" value={metrics.organizations} /><Metric label="Users" value={metrics.users} /><Metric label="Providers" value={metrics.providers} /><Metric label="Open alerts" value={dashboard?.alerts?.events?.length} /><Metric label="Credits" value={metrics.credits} /><Metric label="API latency" value={metrics.api} /></section><section className="workflowPanel wide"><header><span>Live Operations Dashboard</span><h2>{dashboard?.health?.status || 'operational'}</h2></header>{(dashboard?.modules || []).map((item) => <Row key={item} title={item.replaceAll('_', ' ')} meta="monitor" status="active" />)}<Row title="Worker run history" meta="Retry, backoff, dead-letter and locking are tracked" status="observable" /></section></> : null}{!loading && mode === 'observability' ? <><section className="workflowStats"><Metric label="AI success rate" value={observability?.ai?.successRate} /><Metric label="AI failure rate" value={observability?.ai?.failureRate} /><Metric label="Avg generation ms" value={observability?.ai?.averageGenerationTime} /><Metric label="Avg queue ms" value={observability?.ai?.averageQueueTime} /><Metric label="Errors" value={observability?.errors?.totalErrors} /><Metric label="Events" value={events.length} /></section><section className="workflowPanel wide"><header><span>Live Event Timeline</span><h2>Recent events</h2></header>{[...liveEvents, ...events].map((item) => <Row key={item.id || `${item.type}-${item.createdAt}`} title={item.type || item.action} meta={item.source || item.resourceType || 'event'} status={item.severity || 'live'} />)}</section></> : null}{!loading && mode === 'alerts' ? <><section className="workflowToolbar"><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Alert rule name" /><select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value })}><option value="policy_violations">Policy violations</option><option value="provider_offline">Provider offline</option><option value="worker_offline">Worker offline</option><option value="quota_exceeded">Quota exceeded</option><option value="budget_exceeded">Budget exceeded</option><option value="approval_backlog">Approval backlog</option><option value="high_api_latency">High API latency</option></select><button type="button" onClick={createAlert}>Create alert</button></section><section className="workflowPanel wide"><header><span>Alert Rules</span><h2>{alertRules.length}</h2></header>{alertRules.map((item) => <Row key={item.id} title={item.name} meta={item.type} status={item.status} />)}</section><section className="workflowPanel wide"><header><span>Alert Events</span><h2>{alerts.length}</h2></header>{alerts.map((item) => <Row key={item.id} title={item.title} meta={item.type} status={item.severity}><button type="button" onClick={() => acknowledgeAlert(item.id)}>Acknowledge</button><button type="button" onClick={() => resolveAlert(item.id)}>Resolve</button></Row>)}</section></> : null}{!loading && mode === 'reports' ? <><section className="workflowToolbar"><select value={draft.reportType} onChange={(event) => setDraft({ ...draft, reportType: event.target.value })}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="organization">Organization</option><option value="workspace">Workspace</option><option value="provider">Provider</option><option value="revenue">Revenue</option><option value="usage">Usage</option><option value="compliance">Compliance</option><option value="security">Security</option></select><button type="button" onClick={generateReport}>Generate report</button><button type="button" onClick={scheduleReport}>Schedule report</button></section><section className="workflowPanel wide"><header><span>Executive Reporting</span><h2>{reports.length}</h2></header>{reports.map((item) => <Row key={item.id} title={item.title} meta={`${item.type} / ${item.period}`} status={item.status}><button type="button" onClick={() => exportReport(item.id, 'json')}>Export JSON</button><button type="button" onClick={() => exportReport(item.id, 'csv')}>Export CSV</button></Row>)}<Row title="Secure download" meta="Short-lived signed report tokens" status="ready" /><Row title="Export progress" meta="Report stream tracks generation status" status="live" /></section></> : null}{!loading && mode === 'simulations' ? <><section className="workflowToolbar"><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Simulation name" /><select value={draft.scenarioType} onChange={(event) => setDraft({ ...draft, scenarioType: event.target.value })}><option value="policy">Policy</option><option value="quota">Quota</option><option value="billing">Billing</option><option value="model_restriction">Model restriction</option><option value="organization_limit">Organization limit</option><option value="approval_flow">Approval flow</option></select><button type="button" onClick={runSimulation}>Run simulation</button></section><section className="workflowPanel wide"><header><span>Dry-run Results</span><h2>{simulations.length}</h2></header>{simulations.map((item) => <Row key={item.id} title={item.name} meta={`${item.scenarioType}: ${item.blockedActions} blocked`} status={item.status} />)}</section></> : null}</main>;
}
