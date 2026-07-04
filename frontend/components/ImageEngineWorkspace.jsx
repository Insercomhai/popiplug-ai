'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost } from '../lib/api';

const editorTools = ['brush', 'mask', 'crop', 'resize', 'rotate', 'flip', 'layers', 'undo', 'redo', 'zoom'];
const operations = [
  ['generate', 'Text to Image', '/api/image/generate'],
  ['edit', 'Image Editing', '/api/image/edit'],
  ['upscale', 'Upscaling', '/api/image/upscale'],
  ['remove-background', 'Background Removal', '/api/image/remove-background'],
  ['replace-background', 'Background Replacement', '/api/image/replace-background'],
  ['inpaint', 'Inpainting', '/api/image/inpaint'],
  ['outpaint', 'Outpainting', '/api/image/outpaint'],
  ['variation', 'Variations', '/api/image/variation']
];

function Field({ label, children }) {
  return <label className="imageEngineField"><span>{label}</span>{children}</label>;
}

function JobCard({ item }) {
  const job = item.job || {};
  return <article className="imageEngineJob"><div><strong>{item.operation}</strong><span>{item.status || job.status}</span></div><p>{item.prompt}</p><small>{item.model || 'auto'} · {item.provider || 'router'} · {item.width}x{item.height} · {item.creditsUsed || 0} credits</small></article>;
}

export default function ImageEngineWorkspace({ section = 'create', admin = false }) {
  const [styles, setStyles] = useState([]);
  const [models, setModels] = useState([]);
  const [history, setHistory] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [activeOperation, setActiveOperation] = useState('generate');
  const [activeTool, setActiveTool] = useState('brush');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ prompt: '', negativePrompt: '', width: 1024, height: 1024, aspectRatio: '1:1', batchSize: 1, steps: 28, cfgScale: 7, guidance: 7, creativity: 0.5, quality: 'standard', style: 'photorealistic', safetyLevel: 'standard' });

  async function load() {
    const [styleData, modelData] = await Promise.all([apiGet('/api/image/styles'), apiGet('/api/image/models')]);
    setStyles(styleData.styles || []);
    setModels(modelData.models || []);
    if (section === 'history' || admin) setHistory((await apiGet('/api/image/history')).history || []);
    if (admin) setStatistics((await apiGet('/api/image/admin/statistics')).statistics || null);
  }

  useEffect(() => { load().catch((err) => setError(err.message)); }, [section, admin]);

  const endpoint = useMemo(() => operations.find(([id]) => id === activeOperation)?.[2] || '/api/image/generate', [activeOperation]);

  async function submit() {
    try {
      setError('');
      setResult(await apiPost(endpoint, form));
      if (section === 'history' || admin) setHistory((await apiGet('/api/image/history')).history || []);
    } catch (err) {
      setError(err.message);
    }
  }

  return <main className="imageEnginePage">
    <section className="imageEngineHero"><span>{admin ? 'Admin Image Engine' : 'Image Engine'}</span><h1>{admin ? 'Image operations' : 'Create production images'}</h1><p>Provider-agnostic image generation through Model Hub, AI Router, Job Engine and Storage.</p></section>
    {error ? <p className="modelHubError">{error}</p> : null}

    {(section === 'create' || section === 'editor' || admin) ? <section className="imageEngineStudio">
      <aside className="imageEngineControls">
        <div className="imageEngineTabs">{operations.map(([id, label]) => <button className={activeOperation === id ? 'isActive' : ''} type="button" key={id} onClick={() => setActiveOperation(id)}>{label}</button>)}</div>
        <Field label="Prompt"><textarea value={form.prompt} onChange={(event) => setForm({ ...form, prompt: event.target.value })} /></Field>
        <Field label="Negative Prompt"><textarea value={form.negativePrompt} onChange={(event) => setForm({ ...form, negativePrompt: event.target.value })} /></Field>
        <div className="imageEngineGrid2"><Field label="Width"><input type="number" value={form.width} onChange={(event) => setForm({ ...form, width: Number(event.target.value) })} /></Field><Field label="Height"><input type="number" value={form.height} onChange={(event) => setForm({ ...form, height: Number(event.target.value) })} /></Field></div>
        <div className="imageEngineGrid2"><Field label="Seed"><input value={form.seed || ''} onChange={(event) => setForm({ ...form, seed: event.target.value })} /></Field><Field label="Batch"><input type="number" value={form.batchSize} onChange={(event) => setForm({ ...form, batchSize: Number(event.target.value) })} /></Field></div>
        <div className="imageEngineGrid2"><Field label="Style"><select value={form.style} onChange={(event) => setForm({ ...form, style: event.target.value })}>{styles.map((style) => <option key={style} value={style}>{style}</option>)}</select></Field><Field label="Model"><select value={form.model || ''} onChange={(event) => setForm({ ...form, model: event.target.value })}><option value="">Auto</option>{models.map((model) => <option key={model.id} value={model.slug}>{model.name}</option>)}</select></Field></div>
        <div className="imageEngineGrid3"><Field label="CFG"><input type="number" value={form.cfgScale} onChange={(event) => setForm({ ...form, cfgScale: Number(event.target.value) })} /></Field><Field label="Steps"><input type="number" value={form.steps} onChange={(event) => setForm({ ...form, steps: Number(event.target.value) })} /></Field><Field label="Quality"><select value={form.quality} onChange={(event) => setForm({ ...form, quality: event.target.value })}><option>standard</option><option>high</option><option>draft</option></select></Field></div>
        <button className="imageEngineSubmit" type="button" onClick={submit}>Submit image job</button>
      </aside>
      <section className="imageEngineCanvas"><div className="imageEngineToolbar">{editorTools.map((tool) => <button className={activeTool === tool ? 'isActive' : ''} type="button" key={tool} onClick={() => setActiveTool(tool)} title={tool}>{tool}</button>)}</div><div className="imageEnginePreview"><span>Canvas</span><b>{activeTool}</b></div>{result ? <pre><code>{JSON.stringify({ jobId: result.job?.id, generationId: result.generation?.id, status: result.status }, null, 2)}</code></pre> : null}</section>
    </section> : null}

    {(section === 'history' || admin) ? <section className="imageEnginePanel"><header><span>History</span><h2>Generated Images</h2></header><div className="imageEngineHistory">{history.map((item) => <JobCard key={item.id} item={item} />)}</div></section> : null}
    {section === 'styles' ? <section className="imageEnginePanel"><header><span>Styles</span><h2>Built-in styles</h2></header><div className="imageEngineStyleGrid">{styles.map((style) => <article key={style}><div /><strong>{style}</strong></article>)}</div></section> : null}
    {section === 'models' ? <section className="imageEnginePanel"><header><span>Models</span><h2>Image Model Hub</h2></header><div className="imageEngineHistory">{models.map((model) => <article className="imageEngineJob" key={model.id}><div><strong>{model.name}</strong><span>{model.status}</span></div><p>{model.description || 'Image model registered in the Model Hub.'}</p><small>{model.provider?.name || 'Provider'} · {model.creditsCost || 0} credits</small></article>)}</div></section> : null}
    {admin && statistics ? <section className="imageEnginePanel"><header><span>Statistics</span><h2>Analytics</h2></header><div className="adminGrid"><section className="adminCard"><span className="adminBadge">Total Images</span><strong>{statistics.totalImages}</strong></section><section className="adminCard"><span className="adminBadge">Successful</span><strong>{statistics.successfulJobs}</strong></section><section className="adminCard"><span className="adminBadge">Failed</span><strong>{statistics.failedJobs}</strong></section><section className="adminCard"><span className="adminBadge">Credits</span><strong>{statistics.creditsUsed}</strong></section></div></section> : null}
  </main>;
}
