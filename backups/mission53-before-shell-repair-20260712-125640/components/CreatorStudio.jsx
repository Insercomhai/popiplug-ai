'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost, apiPut, apiDelete } from '../lib/api';

const modules = [
  { href: '/creator', label: 'Creator' },
  { href: '/prompts', label: 'Prompts' },
  { href: '/styles', label: 'Styles' },
  { href: '/assets', label: 'Assets' },
  { href: '/assistant', label: 'Assistant' },
  { href: '/workflows', label: 'Workflows' }
];
const generationTypes = ['image', 'video', 'voice', 'music', 'avatar', 'chat'];
function fmtBytes(value = 0) { const size = Number(value || 0); if (size > 1024 ** 3) return `${(size / 1024 ** 3).toFixed(1)} GB`; if (size > 1024 ** 2) return `${(size / 1024 ** 2).toFixed(1)} MB`; return `${Math.round(size / 1024)} KB`; }
function fmtDate(value) { return value ? new Date(value).toLocaleString() : '-'; }

function workspaceLabel(workspace) { return workspace?.name || workspace?.organizationName || (workspace?.type ? `${workspace.type} workspace` : 'Personal workspace'); }

function StudioShell({ title, subtitle, workspace, children }) {
  return <main className="creatorStudio"><section className="creatorHero"><div><span>PopiPlug AI Creator Studio</span><h1>{title}</h1><p>{subtitle}</p>{workspace ? <strong className="creatorBadge">Workspace: {workspaceLabel(workspace)}</strong> : null}</div><nav>{modules.map((item) => <Link href={item.href} key={item.href}>{item.label}</Link>)}</nav></section>{children}</main>;
}

function Dashboard({ data }) {
  const widgets = data?.widgets || {};
  return <><section className="creatorStats"><article><strong>{widgets.credits?.balance || 0}</strong><span>Credits</span></article><article><strong>{fmtBytes(widgets.storage?.bytes || 0)}</strong><span>Storage</span></article><article><strong>{widgets.activeJobs?.length || 0}</strong><span>Active Jobs</span></article><article><strong>{widgets.workflowRuns?.length || 0}</strong><span>Workflow Runs</span></article><article><strong>{widgets.marketplaceSales || 0}</strong><span>Marketplace Sales</span></article><article><strong>{widgets.communityActivity || 0}</strong><span>Community Activity</span></article></section><section className="creatorGrid"><Panel title="Recent Assets">{(widgets.recentAssets || []).map((item) => <Row key={item.id} title={item.title} meta={`${item.type} / ${item.visibility}`} />)}</Panel><Panel title="Notifications">{(widgets.notifications || []).map((item) => <Row key={item.id} title={item.title} meta={item.type || item.status} />)}</Panel><Panel title="AI Usage Analytics">{(widgets.aiUsageAnalytics || []).slice(0, 8).map((item) => <Row key={item.id} title={item.eventType || item.type} meta={fmtDate(item.createdAt)} />)}</Panel></section></>;
}
function Panel({ title, children }) { return <section className="creatorPanel"><header><span>Studio</span><h2>{title}</h2></header><div className="creatorList">{children || <p>No items yet.</p>}</div></section>; }
function Row({ title, meta, action }) { return <div className="creatorRow"><strong>{title}</strong><span>{meta}</span>{action}</div>; }

function PromptStudioPro({ prompts, onRefresh }) {
  const [form, setForm] = useState({ title: 'Launch prompt', modality: 'image', category: 'marketing', content: 'A premium product launch visual with cinematic lighting', negativePrompt: 'low quality, blurry, artifacts' });
  const [result, setResult] = useState('');
  async function save() { await apiPost('/api/prompts', form); setForm({ ...form, title: '', content: '' }); await onRefresh(); }
  async function optimize() { const out = await apiPost('/api/prompts/optimize', form); setResult(out.prompt); setForm({ ...form, content: out.prompt, negativePrompt: out.negativePrompt }); }
  return <section className="creatorSplit"><form className="creatorPanel" onSubmit={(event) => { event.preventDefault(); save(); }}><header><span>Prompt Studio Pro</span><h2>Prompt builder</h2></header><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Prompt title" /><select value={form.modality} onChange={(event) => setForm({ ...form, modality: event.target.value })}>{['image','video','music','voice','avatar','chat'].map((item) => <option key={item}>{item}</option>)}</select><input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Category" /><textarea value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} placeholder="Prompt" /><textarea value={form.negativePrompt} onChange={(event) => setForm({ ...form, negativePrompt: event.target.value })} placeholder="Negative prompt" /><div className="creatorActions"><button type="button" onClick={optimize}>Optimize</button><button type="submit">Save prompt</button></div>{result ? <pre>{result}</pre> : null}</form><Panel title="Prompt Library">{(prompts?.prompts || []).map((prompt) => <Row key={prompt.id} title={prompt.title} meta={`${prompt.modality} / v${prompt.version}`} action={<button type="button" onClick={async () => { await apiDelete(`/api/prompts/${prompt.id}`); await onRefresh(); }}>Delete</button>} />)}</Panel><Panel title="Prompt History">{(prompts?.history || []).map((item) => <Row key={item.id} title={item.action} meta={fmtDate(item.createdAt)} />)}</Panel></section>;
}

function StyleStudio({ styles, onRefresh }) {
  const [form, setForm] = useState({ title: 'Custom cinematic style', type: 'cinematic', prompt: 'cinematic lighting, controlled contrast, premium grade', visibility: 'private' });
  async function save(event) { event.preventDefault(); await apiPost('/api/styles', form); await onRefresh(); }
  return <section className="creatorSplit"><form className="creatorPanel" onSubmit={save}><header><span>Style Studio</span><h2>Save custom style</h2></header><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /><select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>{(styles?.types || ['custom']).map((item) => <option key={item}>{item}</option>)}</select><textarea value={form.prompt} onChange={(event) => setForm({ ...form, prompt: event.target.value })} /><button type="submit">Save style</button></form><section className="creatorCards">{(styles?.styles || []).map((style) => <article key={style.id}><span>{style.type}</span><h2>{style.title}</h2><p>{style.prompt || style.description || 'Preset style'}</p></article>)}</section></section>;
}

function AssetManager({ assets, onRefresh }) {
  const [form, setForm] = useState({ title: 'Campaign asset', type: 'image', visibility: 'private' });
  async function save(event) { event.preventDefault(); await apiPost('/api/assets', form); await onRefresh(); }
  return <section className="creatorSplit"><form className="creatorPanel" onSubmit={save}><header><span>Asset Manager</span><h2>Register asset</h2></header><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /><select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>{(assets?.types || []).map((item) => <option key={item}>{item}</option>)}</select><select value={form.visibility} onChange={(event) => setForm({ ...form, visibility: event.target.value })}><option>private</option><option>shared</option><option>public</option><option>marketplace</option><option>community</option></select><button type="submit">Save asset</button></form><Panel title="Unified Library">{(assets?.assets || []).map((asset) => <Row key={asset.id} title={asset.title} meta={`${asset.type} / ${asset.visibility} / v${asset.version}`} action={<button type="button" onClick={async () => { await apiPost('/api/assets/favorites', { targetType: 'asset', targetId: asset.id }); await onRefresh(); }}>Favorite</button>} />)}</Panel><Panel title="Folders">{(assets?.folders || []).map((folder) => <Row key={folder.id} title={folder.name} meta={folder.visibility} />)}</Panel></section>;
}

function GenerationStudio({ onRefresh }) {
  const [form, setForm] = useState({ modality: 'image', prompt: 'Create a Pixar astronaut video.', quality: 'standard', batchSize: 1, seed: '' });
  const [result, setResult] = useState(null);
  async function launch() { const response = await apiPost('/api/assistant/generate', { message: form.prompt, quality: form.quality, batchSize: form.batchSize, seed: form.seed || null, createWorkflow: true }); setResult(response); await onRefresh(); }
  return <section className="creatorPanel wide"><header><span>Generation Studio</span><h2>Unified generation</h2></header><div className="creatorGenerationTabs">{generationTypes.map((item) => <button className={form.modality === item ? 'active' : ''} type="button" key={item} onClick={() => setForm({ ...form, modality: item })}>{item}</button>)}</div><textarea value={form.prompt} onChange={(event) => setForm({ ...form, prompt: event.target.value })} /><div className="creatorFormGrid"><select value={form.quality} onChange={(event) => setForm({ ...form, quality: event.target.value })}><option>draft</option><option>standard</option><option>high</option></select><input value={form.seed} onChange={(event) => setForm({ ...form, seed: event.target.value })} placeholder="Seed" /><input type="number" min="1" max="8" value={form.batchSize} onChange={(event) => setForm({ ...form, batchSize: Number(event.target.value || 1) })} /></div><button type="button" onClick={launch}>Launch with Copilot</button>{result ? <pre>{JSON.stringify({ jobId: result.job?.job?.id, workflowId: result.workflow?.id, promptId: result.prompt?.id, estimatedCredits: result.plan?.estimatedCredits }, null, 2)}</pre> : null}</section>;
}

function Assistant({ onRefresh }) {
  const [message, setMessage] = useState('Create a Pixar astronaut video.');
  const [conversation, setConversation] = useState([]);
  async function chat(generate = false) { const result = await apiPost(generate ? '/api/assistant/generate' : '/api/assistant/chat', { message, createWorkflow: true }); setConversation((items) => [result, ...items]); await onRefresh(); }
  return <section className="creatorSplit"><div className="creatorPanel"><header><span>PopiPlug Copilot</span><h2>AI Assistant</h2></header><textarea value={message} onChange={(event) => setMessage(event.target.value)} /><div className="creatorActions"><button type="button" onClick={() => chat(false)}>Plan</button><button type="button" onClick={() => chat(true)}>Generate</button></div></div><Panel title="Assistant audit trail">{conversation.map((item, index) => <Row key={index} title={item.plan?.operation || item.message?.intent || 'assistant'} meta={`credits ${item.plan?.estimatedCredits || 0}`} />)}</Panel></section>;
}

export default function CreatorStudio({ mode = 'creator' }) {
  const [dashboard, setDashboard] = useState(null); const [prompts, setPrompts] = useState(null); const [styles, setStyles] = useState(null); const [assets, setAssets] = useState(null); const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
  async function load() { setLoading(true); setError(''); try { const [dash, promptData, styleData, assetData] = await Promise.all([apiGet('/api/creator/dashboard'), apiGet('/api/prompts'), apiGet('/api/styles'), apiGet('/api/assets')]); setDashboard(dash); setPrompts(promptData); setStyles(styleData); setAssets(assetData); } catch (err) { setError(err.message); } finally { setLoading(false); } }
  useEffect(() => { load(); }, []);
  const title = useMemo(() => mode === 'prompts' ? 'Prompt Studio Pro' : mode === 'styles' ? 'Style Studio' : mode === 'assets' ? 'Asset Manager' : mode === 'assistant' ? 'PopiPlug Copilot' : mode === 'dashboard' ? 'Creator Dashboard' : 'AI Creator Studio', [mode]);
  return <StudioShell title={title} subtitle="Create images, videos, music, voice, avatars, chats and workflows from one connected workspace." workspace={dashboard?.workspace}>{error ? <section className="creatorPanel"><p className="creatorError">{error}</p></section> : null}{loading ? <section className="creatorPanel"><p>Loading Creator Studio...</p></section> : null}{!loading && (mode === 'creator' || mode === 'dashboard') ? <><Dashboard data={dashboard} /><GenerationStudio onRefresh={load} /></> : null}{!loading && mode === 'prompts' ? <PromptStudioPro prompts={prompts} onRefresh={load} /> : null}{!loading && mode === 'styles' ? <StyleStudio styles={styles} onRefresh={load} /> : null}{!loading && mode === 'assets' ? <AssetManager assets={assets} onRefresh={load} /> : null}{!loading && mode === 'assistant' ? <Assistant onRefresh={load} /> : null}</StudioShell>;
}
