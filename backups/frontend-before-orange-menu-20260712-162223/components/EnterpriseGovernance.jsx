'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost } from '../lib/api';

const nav = [
  ['/enterprise/governance', 'Governance'],
  ['/enterprise/policies', 'Policies'],
  ['/enterprise/approvals', 'Approvals'],
  ['/enterprise/billing', 'Billing'],
  ['/enterprise/security', 'Security'],
  ['/enterprise/compliance', 'Compliance'],
  ['/enterprise/audit', 'Audit'],
  ['/enterprise/quotas', 'Quotas']
];

function Metric({ label, value }) { return <article><strong>{value ?? 0}</strong><span>{label}</span></article>; }
function Row({ title, meta, status }) { return <div className="workflowRow"><strong>{title}</strong><span>{meta}</span><small>{status}</small></div>; }

export default function EnterpriseGovernance({ mode = 'governance' }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState({ name: '', resource: 'tokens', limit: 1000, title: '' });
  const title = useMemo(() => ({ governance: 'Governance Dashboard', policies: 'Policy Engine', approvals: 'Approval Center', billing: 'Organization Billing', security: 'Security Center', compliance: 'Compliance Center', audit: 'Audit Explorer', quotas: 'Quota Manager' })[mode] || 'Governance Dashboard', [mode]);

  async function load() {
    setLoading(true); setError('');
    try {
      const endpoint = mode === 'governance' ? '/api/governance/dashboard' : mode === 'billing' ? '/api/enterprise/billing' : `/api/${mode}`;
      setData(await apiGet(endpoint));
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [mode]);

  async function createPolicy() { await apiPost('/api/policies', { name: draft.name || 'New policy', category: 'general', rules: { maxPromptLength: 2000 } }); await load(); }
  async function createApproval() { await apiPost('/api/approvals', { title: draft.title || 'Enterprise approval', action: 'governance.review', resourceType: 'governance', approvers: [{ role: 'admin' }] }); await load(); }
  async function createQuota() { await apiPost('/api/quotas', { resource: draft.resource, limit: Number(draft.limit || 0), period: 'day' }); await load(); }

  const dashboard = data?.dashboard || data?.governance || {};
  const policies = data?.policies || dashboard?.policies || [];
  const approvals = data?.approvals || dashboard?.approvals || [];
  const billing = data?.billing || dashboard?.billing || {};
  const security = data?.security || dashboard?.security || {};
  const compliance = data?.compliance || dashboard?.compliance || {};
  const audit = data?.events || dashboard?.audit?.recent || [];
  const quotas = data?.policies || dashboard?.quotas?.policies || [];

  return <main className="workflowStudio"><section className="workflowHero"><div><span>Enterprise Platform</span><h1>{title}</h1><p>Centralized policy, approval, audit, security, compliance, billing and quota controls for organization workspaces.</p></div><div className="workflowHeroActions">{nav.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}</div></section><section className="workflowStats"><article><strong>Approval Required</strong><span>Manual or conditional gates</span></article><article><strong>Policy Violations</strong><span>Blocked before execution</span></article><article><strong>Quota Remaining</strong><span>Daily and monthly usage</span></article><article><strong>Budget Remaining</strong><span>Cost center controls</span></article><article><strong>Pending Approval</strong><span>Approval center queue</span></article><article><strong>Audit Timeline</strong><span>Every governed action</span></article></section>{error ? <section className="workflowPanel"><p className="workflowError">{error}</p></section> : null}{loading ? <section className="workflowPanel"><p>Loading enterprise controls...</p></section> : null}{!loading && mode === 'governance' ? <><section className="workflowStats"><Metric label="Audit events" value={dashboard?.audit?.total} /><Metric label="Pending approvals" value={dashboard?.approvals?.length} /><Metric label="Policies" value={dashboard?.policies?.length} /><Metric label="Risk events" value={dashboard?.risks?.events?.length} /></section><section className="workflowPanel wide"><header><span>Organization health</span><h2>{dashboard?.health?.status || 'healthy'}</h2></header>{(dashboard?.modules || []).map((item) => <Row key={item} title={item.replaceAll('_', ' ')} meta="enabled" status="active" />)}</section></> : null}{!loading && mode === 'policies' ? <><section className="workflowToolbar"><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Policy name" /><button type="button" onClick={createPolicy}>Create policy</button></section><section className="workflowPanel wide">{policies.map((item) => <Row key={item.id} title={item.name} meta={item.category} status={item.status} />)}</section></> : null}{!loading && mode === 'approvals' ? <><section className="workflowToolbar"><input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="Approval title" /><button type="button" onClick={createApproval}>Request approval</button></section><section className="workflowPanel wide">{approvals.map((item) => <Row key={item.id} title={item.title} meta={item.action} status={item.status} />)}</section></> : null}{!loading && mode === 'billing' ? <><section className="workflowStats"><Metric label="Balance" value={billing?.wallet?.balance} /><Metric label="Reserved" value={billing?.wallet?.reserved} /><Metric label="Budgets" value={billing?.budgets?.length} /><Metric label="Cost centers" value={billing?.costCenters?.length} /></section><section className="workflowPanel wide">{(billing?.allocations || []).map((item) => <Row key={item.id} title={item.category} meta={`${item.credits} credits`} status={item.provider || 'internal'} />)}</section></> : null}{!loading && mode === 'security' ? <><section className="workflowStats"><Metric label="Policies" value={security?.policies?.length} /><Metric label="Devices" value={security?.trustedDevices?.length} /><Metric label="Sessions" value={security?.sessions?.length} /><Metric label="API keys" value={security?.apiKeys?.length} /></section><section className="workflowPanel wide">{(security?.controls || []).map((item) => <Row key={item} title={item.replaceAll('_', ' ')} meta="control" status="ready" />)}</section></> : null}{!loading && mode === 'compliance' ? <><section className="workflowStats"><Metric label="Requests" value={compliance?.requests?.length} /><Metric label="Events" value={compliance?.events?.length} /><Metric label="Retention" value={compliance?.retentionPolicies?.length} /><Metric label="Frameworks" value={compliance?.frameworks?.length} /></section><section className="workflowPanel wide">{(compliance?.frameworks || []).map((item) => <Row key={item} title={item} meta="framework" status="prepared" />)}</section></> : null}{!loading && mode === 'audit' ? <section className="workflowPanel wide"><header><span>Audit Explorer</span><h2>Recent events</h2></header>{audit.map((item) => <Row key={item.id} title={item.action} meta={item.resourceType || 'event'} status={item.severity} />)}</section> : null}{!loading && mode === 'quotas' ? <><section className="workflowToolbar"><input value={draft.resource} onChange={(event) => setDraft({ ...draft, resource: event.target.value })} /><input type="number" value={draft.limit} onChange={(event) => setDraft({ ...draft, limit: event.target.value })} /><button type="button" onClick={createQuota}>Create quota</button></section><section className="workflowPanel wide">{quotas.map((item) => <Row key={item.id} title={item.resource} meta={`${item.limit} / ${item.period}`} status={item.status} />)}</section></> : null}</main>;
}

