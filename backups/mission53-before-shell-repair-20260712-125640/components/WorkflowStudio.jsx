'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { apiDelete, apiGet, apiPost, apiPut } from '../lib/api';

const starterDefinition = {
  nodes: [
    { nodeKey: 'input_1', type: 'text_input', label: 'Text Input', position: { x: 40, y: 80 }, config: { value: '{{input.prompt}}' } },
    { nodeKey: 'chat_1', type: 'chat_completion', label: 'Chat Completion', position: { x: 330, y: 80 }, config: { prompt: '{{node.input_1.text}}' } },
    { nodeKey: 'response_1', type: 'api_response', label: 'API Response', position: { x: 620, y: 80 }, config: {} }
  ],
  edges: [
    { edgeKey: 'input_chat', sourceNodeKey: 'input_1', targetNodeKey: 'chat_1' },
    { edgeKey: 'chat_response', sourceNodeKey: 'chat_1', targetNodeKey: 'response_1' }
  ],
  variables: []
};

function fmtDate(value) { return value ? new Date(value).toLocaleString() : '-'; }
function pickWorkflows(data) { return data?.workflows || data?.items || []; }
function workspaceLabel(workspace) { return workspace?.name || workspace?.organizationName || (workspace?.type ? `${workspace.type} workspace` : 'Personal workspace'); }
function definitionFromWorkflow(workflow) { return { nodes: workflow?.nodes || [], edges: workflow?.edges || [], variables: workflow?.variables || [] }; }
function uid(prefix) { return `${prefix}_${Math.random().toString(36).slice(2, 8)}`; }

function WorkflowCard({ workflow, onDuplicate, onDelete, readonly = false }) {
  return <article className="workflowCard"><div><span className="workflowBadge">{workflow.status || 'draft'}</span><h2>{workflow.title}</h2><p>{workflow.description || 'No description yet.'}</p></div><div className="workflowMeta"><span>{workflow.nodes?.length || 0} nodes</span><span>{workflow.edges?.length || 0} edges</span><span>{workflow.visibility || 'private'}</span></div><div className="workflowActions"><Link href={`/workflows/${workflow.id}`}>Open</Link>{!readonly ? <button type="button" onClick={() => onDuplicate(workflow.id)}>Duplicate</button> : null}{!readonly ? <button type="button" onClick={() => onDelete(workflow.id)}>Delete</button> : null}</div></article>;
}

function WorkflowForm({ initial = {}, onSubmit, submitLabel = 'Save workflow' }) {
  const [title, setTitle] = useState(initial.title || 'Untitled workflow');
  const [description, setDescription] = useState(initial.description || '');
  const [status, setStatus] = useState(initial.status || 'draft');
  const [visibility, setVisibility] = useState(initial.visibility || 'private');
  const [definition, setDefinition] = useState(initial.definition || starterDefinition);
  const [error, setError] = useState('');
  async function submit(event) { event.preventDefault(); setError(''); try { await onSubmit({ title, description, status, visibility, definition }); } catch (err) { setError(err.message); } }
  return <form className="workflowPanel workflowForm" onSubmit={submit}><label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} /></label><label>Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} /></label><div className="workflowFormGrid"><label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option>draft</option><option>active</option><option>archived</option></select></label><label>Visibility<select value={visibility} onChange={(event) => setVisibility(event.target.value)}><option>private</option><option>shared</option><option>public</option></select></label></div>{error ? <p className="workflowError">{error}</p> : null}<button type="submit">{submitLabel}</button></form>;
}

function Palette({ registry, onAdd }) {
  const groups = useMemo(() => registry.reduce((acc, node) => { acc[node.category] ||= []; acc[node.category].push(node); return acc; }, {}), [registry]);
  return <aside className="workflowPalette"><h2>Nodes</h2>{Object.entries(groups).map(([category, nodes]) => <div key={category}><strong>{category}</strong>{nodes.filter((node) => ['text_input', 'image_upload', 'image_generation', 'chat_completion', 'prompt_enhancement', 'thumbnail', 'resize', 'if_else', 'delay', 'save_to_media_library', 'webhook', 'api_response'].includes(node.type)).map((node) => <button draggable type="button" key={node.type} onDragStart={(event) => event.dataTransfer.setData('node/type', node.type)} onClick={() => onAdd(node.type)}>{node.label}</button>)}</div>)}</aside>;
}

function nodeConfigFields(type) {
  const common = [{ key: 'label', label: 'Display label', kind: 'text' }];
  const fields = {
    text_input: [{ key: 'value', label: 'Default text', kind: 'textarea' }],
    image_upload: [{ key: 'url', label: 'Image URL', kind: 'text' }],
    image_generation: [{ key: 'prompt', label: 'Prompt', kind: 'textarea' }, { key: 'size', label: 'Size', kind: 'text' }],
    chat_completion: [{ key: 'prompt', label: 'Prompt', kind: 'textarea' }, { key: 'system', label: 'System message', kind: 'textarea' }],
    prompt_enhancement: [{ key: 'prompt', label: 'Prompt', kind: 'textarea' }],
    thumbnail: [{ key: 'width', label: 'Width', kind: 'number' }, { key: 'height', label: 'Height', kind: 'number' }],
    resize: [{ key: 'width', label: 'Width', kind: 'number' }, { key: 'height', label: 'Height', kind: 'number' }],
    if_else: [{ key: 'condition', label: 'Condition', kind: 'text' }],
    delay: [{ key: 'ms', label: 'Delay ms', kind: 'number' }],
    webhook: [{ key: 'url', label: 'Webhook URL', kind: 'text' }, { key: 'method', label: 'Method', kind: 'text' }],
    publish_to_marketplace: [{ key: 'title', label: 'Marketplace title', kind: 'text' }, { key: 'description', label: 'Description', kind: 'textarea' }],
    publish_to_community: [{ key: 'title', label: 'Community title', kind: 'text' }, { key: 'description', label: 'Description', kind: 'textarea' }]
  };
  return [...common, ...(fields[type] || [])];
}

function Builder({ workflow, registry, onSave, onRun, runs, onRefreshRuns }) {
  const [definition, setDefinition] = useState(definitionFromWorkflow(workflow));
  const [selected, setSelected] = useState(null);
  const [connectFrom, setConnectFrom] = useState(null);
  const [dragNode, setDragNode] = useState(null);
  const [runInput, setRunInput] = useState('{"prompt":"Write a short launch caption"}');
  const [validation, setValidation] = useState('');
  const [logs, setLogs] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [outputs, setOutputs] = useState([]);
  const [activeRunId, setActiveRunId] = useState('');
  const [streamEvents, setStreamEvents] = useState([]);
  const [triggerDraft, setTriggerDraft] = useState({ type: 'manual', name: '', schedule: '', webhookSecret: '' });
  const [triggers, setTriggers] = useState([]);
  const [viewport, setViewport] = useState({ zoom: 1, panX: 0, panY: 0 });
  const selectedNode = definition.nodes.find((node) => node.nodeKey === selected);
  const nodeOutput = outputs.find((item) => item.nodeKey === selected);

  useEffect(() => { setDefinition(definitionFromWorkflow(workflow)); }, [workflow?.id]);
  useEffect(() => { loadTriggers(); }, [workflow?.id]);
  useEffect(() => {
    if (!activeRunId) return undefined;
    const source = new EventSource(`/api/workflows/runs/${activeRunId}/stream`);
    source.onmessage = (event) => {
      try { setStreamEvents((current) => [...current.slice(-30), JSON.parse(event.data)]); } catch { setStreamEvents((current) => [...current.slice(-30), { event: event.data }]); }
    };
    source.onerror = () => source.close();
    return () => source.close();
  }, [activeRunId]);

  async function loadTriggers() {
    if (!workflow?.id) return;
    try { const result = await apiGet(`/api/workflows/${workflow.id}/triggers`); setTriggers(result.triggers || []); } catch { setTriggers([]); }
  }

  function addNode(type, position = null) {
    const meta = registry.find((item) => item.type === type) || { label: type };
    const nodeKey = uid(type);
    setDefinition((current) => ({ ...current, nodes: [...current.nodes, { nodeKey, type, label: meta.label, position: position || { x: 60 + current.nodes.length * 30, y: 80 + current.nodes.length * 24 }, config: {} }] }));
    setSelected(nodeKey);
  }

  function connect(nodeKey) {
    if (!connectFrom) { setConnectFrom(nodeKey); return; }
    if (connectFrom === nodeKey) { setConnectFrom(null); return; }
    const edgeKey = `${connectFrom}_${nodeKey}`.slice(0, 70);
    setDefinition((current) => current.edges.some((edge) => edge.sourceNodeKey === connectFrom && edge.targetNodeKey === nodeKey) ? current : { ...current, edges: [...current.edges, { edgeKey, sourceNodeKey: connectFrom, targetNodeKey: nodeKey }] });
    setConnectFrom(null);
  }

  function updateNode(patch) { setDefinition((current) => ({ ...current, nodes: current.nodes.map((node) => node.nodeKey === selected ? { ...node, ...patch } : node) })); }
  function updateNodeConfig(key, value) { updateNode({ config: { ...(selectedNode?.config || {}), [key]: value } }); }
  function updateConfig(value) { try { updateNode({ config: JSON.parse(value || '{}'), configText: undefined }); } catch { updateNode({ configText: value }); } }
  function edgeLine(edge) {
    const source = definition.nodes.find((node) => node.nodeKey === edge.sourceNodeKey);
    const target = definition.nodes.find((node) => node.nodeKey === edge.targetNodeKey);
    if (!source || !target) return null;
    const x1 = (source.position?.x || 0) + 190;
    const y1 = (source.position?.y || 0) + 44;
    const x2 = target.position?.x || 0;
    const y2 = (target.position?.y || 0) + 44;
    return `M ${x1} ${y1} C ${x1 + 80} ${y1}, ${x2 - 80} ${y2}, ${x2} ${y2}`;
  }

  async function validate() { try { const result = await apiPost(`/api/workflows/${workflow.id}/validate`, { definition }); setValidation(`Valid: ${result.order.join(' -> ')}`); } catch (err) { setValidation(err.message); } }
  async function run(startNodeKey = null) {
    const input = JSON.parse(runInput || '{}');
    await onSave(definition);
    const result = startNodeKey ? await apiPost(`/api/workflows/${workflow.id}/run-from-node`, { input, nodeKey: startNodeKey }) : await onRun(input);
    const runId = result.run?.id;
    setActiveRunId(runId || '');
    setLogs(result.run?.logs || []);
    if (runId) await loadRunDetails(runId);
    await onRefreshRuns();
  }
  async function loadRunDetails(runId) {
    setActiveRunId(runId);
    const [logResult, timelineResult, outputResult] = await Promise.all([apiGet(`/api/workflows/runs/${runId}/logs`), apiGet(`/api/workflows/runs/${runId}/timeline`), apiGet(`/api/workflows/runs/${runId}/outputs`)]);
    setLogs(logResult.logs || []);
    setTimeline(timelineResult.timeline || []);
    setOutputs(outputResult.nodeOutputs || []);
  }
  async function retryNode(nodeKey) {
    if (!activeRunId || !nodeKey) return;
    const result = await apiPost(`/api/workflows/runs/${activeRunId}/retry-node/${nodeKey}`, {});
    const runId = result.run?.id;
    if (runId) await loadRunDetails(runId);
    await onRefreshRuns();
  }
  async function createTrigger() {
    const payload = { type: triggerDraft.type, name: triggerDraft.name || triggerDraft.type, config: {} };
    if (triggerDraft.type === 'schedule') payload.config.intervalSeconds = Number(triggerDraft.schedule || 3600);
    if (triggerDraft.type === 'webhook') payload.config.secret = triggerDraft.webhookSecret;
    await apiPost(`/api/workflows/${workflow.id}/triggers`, payload);
    setTriggerDraft({ type: 'manual', name: '', schedule: '', webhookSecret: '' });
    await loadTriggers();
  }
  async function deleteTrigger(triggerId) { await apiDelete(`/api/workflows/${workflow.id}/triggers/${triggerId}`); await loadTriggers(); }
  function exportJson() { const payload = { format: 'popiplug.workflow.v1', title: workflow.title, description: workflow.description, definition }; navigator.clipboard?.writeText(JSON.stringify(payload, null, 2)); setValidation('Export JSON copied to clipboard.'); }
  function dropNode(event) { const type = event.dataTransfer.getData('node/type'); if (type) addNode(type, { x: Math.max(0, (event.nativeEvent.offsetX - viewport.panX) / viewport.zoom), y: Math.max(0, (event.nativeEvent.offsetY - viewport.panY) / viewport.zoom) }); }

  return <section className="workflowBuilder"><Palette registry={registry} onAdd={addNode} /><div className="workflowCanvasWrap"><div className="workflowBuilderBar"><button type="button" onClick={() => onSave(definition)}>Save graph</button><button type="button" onClick={validate}>Validate</button><button type="button" onClick={() => run()}>Run workflow</button><button type="button" onClick={() => run(selectedNode?.nodeKey)} disabled={!selectedNode}>Run from node</button><button type="button" onClick={exportJson}>Export JSON</button><button type="button" onClick={() => setViewport((view) => ({ ...view, zoom: Math.max(0.5, Number((view.zoom - 0.1).toFixed(2))) }))}>-</button><button type="button" onClick={() => setViewport({ zoom: 1, panX: 0, panY: 0 })}>{Math.round(viewport.zoom * 100)}%</button><button type="button" onClick={() => setViewport((view) => ({ ...view, zoom: Math.min(1.8, Number((view.zoom + 0.1).toFixed(2))) }))}>+</button><button type="button" onClick={() => setViewport((view) => ({ ...view, panX: view.panX - 40 }))}>Pan left</button><button type="button" onClick={() => setViewport((view) => ({ ...view, panX: view.panX + 40 }))}>Pan right</button><span>{validation}</span></div><div className="workflowCanvas" onDragOver={(event) => event.preventDefault()} onDrop={dropNode}>
    <div className="workflowCanvasInner" style={{ transform: `translate(${viewport.panX}px, ${viewport.panY}px) scale(${viewport.zoom})` }}><svg className="workflowEdgeLayer" width="1800" height="1100">{definition.edges.map((edge) => { const d = edgeLine(edge); return d ? <path key={edge.edgeKey} d={d} /> : null; })}</svg>{definition.nodes.map((node) => <button className={`workflowNode ${selected === node.nodeKey ? 'isSelected' : ''} ${connectFrom === node.nodeKey ? 'isConnecting' : ''} ${outputs.some((item) => item.nodeKey === node.nodeKey && item.status === 'failed') ? 'isFailed' : ''}`} style={{ left: node.position?.x || 0, top: node.position?.y || 0 }} draggable type="button" key={node.nodeKey} onClick={() => setSelected(node.nodeKey)} onDoubleClick={() => connect(node.nodeKey)} onDragStart={() => setDragNode(node.nodeKey)} onDragEnd={(event) => { const rect = event.currentTarget.parentElement.getBoundingClientRect(); setDefinition((current) => ({ ...current, nodes: current.nodes.map((item) => item.nodeKey === dragNode ? { ...item, position: { x: Math.max(0, (event.clientX - rect.left) / viewport.zoom), y: Math.max(0, (event.clientY - rect.top) / viewport.zoom) } } : item) })); }}><span>{node.type}</span><strong>{node.label}</strong><small>{node.nodeKey}</small>{outputs.find((item) => item.nodeKey === node.nodeKey) ? <em>{outputs.find((item) => item.nodeKey === node.nodeKey)?.durationMs || 0}ms</em> : null}</button>)}</div><div className="workflowMinimap">{definition.nodes.map((node) => <span key={node.nodeKey} style={{ left: `${Math.min(88, ((node.position?.x || 0) / 12))}%`, top: `${Math.min(82, ((node.position?.y || 0) / 8))}%` }} />)}</div>
  </div></div><aside className="workflowInspector"><h2>Node config</h2>{selectedNode ? <><label>Label<input value={selectedNode.label} onChange={(event) => updateNode({ label: event.target.value })} /></label>{nodeConfigFields(selectedNode.type).filter((field) => field.key !== 'label').map((field) => <label key={field.key}>{field.label}{field.kind === 'textarea' ? <textarea value={selectedNode.config?.[field.key] || ''} onChange={(event) => updateNodeConfig(field.key, event.target.value)} /> : <input type={field.kind === 'number' ? 'number' : 'text'} value={selectedNode.config?.[field.key] || ''} onChange={(event) => updateNodeConfig(field.key, field.kind === 'number' ? Number(event.target.value || 0) : event.target.value)} />}</label>)}<label>Config JSON<textarea value={selectedNode.configText ?? JSON.stringify(selectedNode.config || {}, null, 2)} onChange={(event) => updateConfig(event.target.value)} /></label><div className="workflowFormGrid"><button type="button" onClick={() => connect(selectedNode.nodeKey)}>{connectFrom ? 'Finish connection' : 'Start connection'}</button><button type="button" onClick={() => retryNode(selectedNode.nodeKey)} disabled={!activeRunId}>Retry node</button></div><button type="button" onClick={() => setDefinition((current) => ({ ...current, nodes: current.nodes.filter((node) => node.nodeKey !== selectedNode.nodeKey), edges: current.edges.filter((edge) => edge.sourceNodeKey !== selectedNode.nodeKey && edge.targetNodeKey !== selectedNode.nodeKey) }))}>Delete node</button>{nodeOutput ? <div className="workflowOutputPreview"><strong>Output preview</strong><pre>{JSON.stringify(nodeOutput.preview || nodeOutput.output || nodeOutput.error, null, 2)}</pre></div> : null}</> : <p>Select a node on the canvas.</p>}<h2>Run input</h2><textarea value={runInput} onChange={(event) => setRunInput(event.target.value)} /><h2>Triggers</h2><div className="workflowFormGrid"><select value={triggerDraft.type} onChange={(event) => setTriggerDraft({ ...triggerDraft, type: event.target.value })}><option value="manual">manual</option><option value="schedule">schedule</option><option value="webhook">webhook</option></select><input value={triggerDraft.name} onChange={(event) => setTriggerDraft({ ...triggerDraft, name: event.target.value })} placeholder="Trigger name" /></div>{triggerDraft.type === 'schedule' ? <input value={triggerDraft.schedule} onChange={(event) => setTriggerDraft({ ...triggerDraft, schedule: event.target.value })} placeholder="Interval seconds" /> : null}{triggerDraft.type === 'webhook' ? <input value={triggerDraft.webhookSecret} onChange={(event) => setTriggerDraft({ ...triggerDraft, webhookSecret: event.target.value })} placeholder="Webhook secret" /> : null}<button type="button" onClick={createTrigger}>Save trigger</button>{triggers.map((trigger) => <div className="workflowRow" key={trigger.id}><strong>{trigger.name || trigger.type}</strong><span>{trigger.type} / {trigger.status}</span><button type="button" onClick={() => deleteTrigger(trigger.id)}>Delete</button></div>)}<h2>Run history</h2>{(runs || []).map((run) => <button type="button" key={run.id} onClick={() => loadRunDetails(run.id)}>{run.status} {fmtDate(run.createdAt)}</button>)}<h2>Timeline</h2><div className="workflowLogList">{timeline.map((item) => <div className={item.level === 'error' ? 'isError' : ''} key={item.id}><strong>{item.event}</strong><span>{item.nodeKey || 'run'} {item.durationMs ? `${item.durationMs}ms` : ''}</span><small>{item.message}</small></div>)}</div><h2>Live run</h2><div className="workflowLogList">{streamEvents.map((item, index) => <div key={`${item.id || item.event}-${index}`}><strong>{item.event || item.status}</strong><span>{item.nodeKey || item.metadata?.nodeKey || 'run'}</span><small>{item.message || item.createdAt}</small></div>)}</div><h2>Execution logs</h2><div className="workflowLogList">{logs.map((log) => <div className={log.level === 'error' ? 'isError' : ''} key={log.id || `${log.event}-${log.createdAt}`}><strong>{log.event}</strong><span>{log.metadata?.nodeKey || 'run'}</span><small>{log.message}</small></div>)}</div></aside></section>;
}
function NodeRegistry({ registry = [] }) {
  const groups = useMemo(() => registry.reduce((acc, node) => { acc[node.category] ||= []; acc[node.category].push(node); return acc; }, {}), [registry]);
  return <section className="workflowPanel wide"><header><span>Registry</span><h2>Node types</h2></header><div className="workflowRegistry">{Object.entries(groups).map(([category, nodes]) => <div key={category}><strong>{category}</strong>{nodes.map((node) => <span key={node.type}>{node.label}</span>)}</div>)}</div></section>;
}

export default function WorkflowStudio({ mode = 'list', workflowId = null }) {
  const [data, setData] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [registry, setRegistry] = useState([]);
  const [importJson, setImportJson] = useState('');
  const [permission, setPermission] = useState({ email: '', accessLevel: 'read', role: 'viewer' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [workspace, setWorkspace] = useState(null);

  async function load() {
    setLoading(true); setError('');
    try {
      const currentWorkspace = await apiGet('/api/workspaces/current').catch(() => null);
      setWorkspace(currentWorkspace?.workspace || null);
      if (mode === 'admin') setData(await apiGet('/api/admin/workflows'));
      else if (mode === 'detail') { const [workflowResult, registryResult, runsResult] = await Promise.all([apiGet(`/api/workflows/${workflowId}`), apiGet('/api/workflows/registry/nodes'), apiGet(`/api/workflows/${workflowId}/runs`)]); setRegistry(registryResult.nodeRegistry || []); setData({ ...workflowResult, runs: runsResult.runs || [] }); }
      else if (mode === 'templates') { const result = await apiGet('/api/workflows/templates'); setTemplates(result.templates || []); setRegistry(result.nodeRegistry || []); setData(result); }
      else setData(await apiGet('/api/workflows'));
    } catch (err) { setError(err.message); setData(null); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [mode, workflowId]);

  async function createWorkflow(payload) { const result = await apiPost('/api/workflows', payload); window.location.href = `/workflows/${result.workflow.id}`; }
  async function saveGraph(definition) { await apiPut(`/api/workflows/${workflowId}`, { definition, versionNotes: 'Visual builder save' }); await load(); }
  async function updateWorkflow(payload) { await apiPut(`/api/workflows/${workflowId}`, payload); await load(); }
  async function runWorkflow(input) { return apiPost(`/api/workflows/${workflowId}/run`, { input }); }
  async function duplicateWorkflow(id) { await apiPost(`/api/workflows/${id}/duplicate`, {}); await load(); }
  async function deleteWorkflow(id) { await apiDelete(`/api/workflows/${id}`); await load(); }
  async function importWorkflow() { const result = await apiPost('/api/workflows/import', JSON.parse(importJson)); window.location.href = `/workflows/${result.workflow.id}`; }
  async function createFromTemplate(slug) { const result = await apiPost('/api/workflows', { templateSlug: slug }); window.location.href = `/workflows/${result.workflow.id}`; }
  async function savePermission() { await apiPost(`/api/workflows/${workflowId}/permissions`, permission); setPermission({ email: '', accessLevel: 'read', role: 'viewer' }); await load(); }

  const workflows = pickWorkflows(data);
  const workflow = data?.workflow;
  return <main className="workflowStudio"><section className="workflowHero"><div><span>AI Workflow Studio</span><h1>{mode === 'admin' ? 'Admin workflows' : mode === 'new' ? 'Create workflow' : mode === 'templates' ? 'Workflow templates' : mode === 'history' ? 'Workflow history' : workflow?.title || 'Workflows'}</h1><p>Visual no-code workflow builder with connected nodes, executable runs, node logs and retryable failures.</p>{workspace ? <strong className="workflowBadge">Workspace: {workspaceLabel(workspace)}</strong> : null}</div><div className="workflowHeroActions"><Link href="/workflows">List</Link><Link href="/workflows/new">New</Link><Link href="/workflows/templates">Templates</Link><Link href="/workflows/history">History</Link></div></section>{error ? <section className="workflowPanel"><p className="workflowError">{error}</p></section> : null}{loading ? <section className="workflowPanel"><p>Loading workflows...</p></section> : null}{!loading && mode === 'new' ? <WorkflowForm onSubmit={createWorkflow} submitLabel="Create workflow" /> : null}{!loading && mode === 'list' ? <><section className="workflowToolbar"><textarea value={importJson} onChange={(event) => setImportJson(event.target.value)} placeholder='Paste workflow JSON import payload' /><button type="button" onClick={importWorkflow} disabled={!importJson.trim()}>Import JSON</button></section><section className="workflowGrid">{workflows.map((item) => <WorkflowCard key={item.id} workflow={item} onDuplicate={duplicateWorkflow} onDelete={deleteWorkflow} />)}</section></> : null}{!loading && mode === 'detail' && workflow ? <><section className="workflowDetailGrid"><WorkflowForm initial={{ ...workflow, definition: definitionFromWorkflow(workflow) }} onSubmit={updateWorkflow} /><section className="workflowPanel"><header><span>Versions</span><h2>Version history</h2></header>{(workflow.versions || []).map((version) => <div className="workflowRow" key={version.id}><strong>v{version.version}</strong><span>{version.notes || version.status}</span><small>{fmtDate(version.createdAt)}</small></div>)}</section><section className="workflowPanel"><header><span>Permissions</span><h2>Sharing</h2></header><div className="workflowFormGrid"><input value={permission.email} onChange={(event) => setPermission({ ...permission, email: event.target.value })} placeholder="teammate@example.com" /><select value={permission.accessLevel} onChange={(event) => setPermission({ ...permission, accessLevel: event.target.value })}><option value="read">read</option><option value="write">write</option></select></div><button type="button" onClick={savePermission}>Save permission</button>{(workflow.permissions || []).map((item) => <div className="workflowRow" key={item.id}><strong>{item.email || item.userId}</strong><span>{item.accessLevel}</span><small>{item.role}</small></div>)}</section></section><Builder workflow={workflow} registry={registry} runs={data?.runs || workflow.runs || []} onSave={saveGraph} onRun={runWorkflow} onRefreshRuns={load} /></> : null}{!loading && mode === 'templates' ? <><section className="workflowGrid">{templates.map((template) => <article className="workflowCard" key={template.slug}><span className="workflowBadge">{template.category || 'template'}</span><h2>{template.title}</h2><p>{template.description}</p><div className="workflowActions"><button type="button" onClick={() => createFromTemplate(template.slug)}>Use template</button></div></article>)}</section><NodeRegistry registry={registry} /></> : null}{!loading && mode === 'history' ? <section className="workflowPanel wide"><header><span>History</span><h2>Recent workflow versions and runs</h2></header>{workflows.flatMap((item) => (item.versions || []).map((version) => ({ item, version }))).map(({ item, version }) => <div className="workflowRow" key={version.id}><strong>{item.title}</strong><span>v{version.version}</span><small>{fmtDate(version.createdAt)}</small></div>)}</section> : null}{!loading && mode === 'admin' ? <><section className="workflowStats"><article><strong>{data?.metrics?.total || 0}</strong><span>Total</span></article><article><strong>{data?.metrics?.runs || 0}</strong><span>Runs</span></article><article><strong>{data?.metrics?.failedRuns || 0}</strong><span>Failed runs</span></article><article><strong>{data?.metrics?.nodeFailures || 0}</strong><span>Node failures</span></article></section><section className="workflowGrid">{(data?.workflows || []).map((item) => <WorkflowCard key={item.id} workflow={item} readonly />)}</section><section className="workflowPanel wide"><header><span>Runs</span><h2>Admin run monitor</h2></header>{(data?.runs || []).map((run) => <div className="workflowRow" key={run.id}><strong>{run.workflow?.title || run.workflowId}</strong><span>{run.status} / {run.durationMs || 0}ms</span><small>{run.workflow?.owner?.email || run.userId}</small></div>)}</section></> : null}</main>;
}



