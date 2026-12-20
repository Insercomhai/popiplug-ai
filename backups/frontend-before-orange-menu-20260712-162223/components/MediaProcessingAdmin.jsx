'use client';

import { useEffect, useState } from 'react';
import { apiGet, apiPost } from '../lib/api';

const endpoints = {
  processing: '/api/media/admin/processing',
  thumbnails: '/api/media/admin/thumbnails',
  failures: '/api/media/admin/failures',
  transforms: '/api/media/admin/transforms',
  video: '/api/media/admin/video',
  audio: '/api/media/admin/audio',
  documents: '/api/media/admin/documents',
  previews: '/api/media/admin/previews',
  health: '/api/media/admin/health'
};

function statusText(check) {
  if (!check) return 'unknown';
  return check.message || check.version || check.path || check.provider || (check.active !== undefined ? `${check.active} active / ${check.total} total` : 'ready');
}

export default function MediaProcessingAdmin({ view = 'processing' }) {
  const [data, setData] = useState({});
  const [error, setError] = useState('');
  async function load() {
    setError('');
    try { setData(await apiGet(endpoints[view] || endpoints.processing)); }
    catch (err) { setError(err.message); }
  }
  async function retry(id) {
    await apiPost(`/api/media/processing/jobs/${id}/retry`, {});
    await load();
  }
  useEffect(() => { load(); }, [view]);
  const jobs = data.jobs || [];
  const logs = data.logs || [];
  const failures = data.failures || [];
  const thumbnails = data.thumbnails || [];
  const transforms = data.transforms || [];
  const files = data.files || [];
  return <section className="adminPanel">
    <div className="adminHero"><div><span className="appEyebrow">Media processing</span><h1>{view}</h1><p>Thumbnail generation, optimization transforms, media previews, metadata extraction and processing failures.</p></div><div className="adminHeroStats"><div><strong>{data.stats?.thumbnails || thumbnails.length}</strong><span>Thumbnails</span></div><div><strong>{data.stats?.transforms || transforms.length}</strong><span>Transforms</span></div><div><strong>{data.stats?.failures || failures.length}</strong><span>Failures</span></div></div></div>
    {error ? <section className="adminTablePanel"><p>{error}</p></section> : null}
    {view === 'health' ? <section className="adminTablePanel"><header><span className="adminBadge">Health</span><h2>Native workers</h2></header><div className="adminTable">{Object.entries(data.checks || {}).map(([key, check]) => <div className="adminRow" key={key}><div><strong>{key}</strong><span>{statusText(check)}</span></div><span>{check?.status || 'unknown'}</span></div>)}</div></section> : null}
    {view === 'processing' ? <section className="adminTablePanel"><header><span className="adminBadge">Jobs</span><h2>Recent processing</h2></header><div className="adminTable">{jobs.length ? jobs.map((job) => <div className="adminRow" key={job.id}><div><strong>{job.file?.originalName || job.fileId}</strong><span>{job.type} / {job.status} / attempts {job.attempts}</span></div><span>{job.file?.width || '-'} x {job.file?.height || '-'}</span>{job.status === 'failed' ? <button type="button" onClick={() => retry(job.id)}>Retry</button> : null}</div>) : <p className="adminEmpty">No processing jobs yet.</p>}</div></section> : null}
    {view === 'processing' ? <section className="adminTablePanel"><header><span className="adminBadge">Logs</span><h2>Audit log</h2></header><div className="adminTable">{logs.length ? logs.map((log) => <div className="adminRow" key={log.id}><div><strong>{log.event}</strong><span>{log.level} / {log.message || 'no message'}</span></div><span>{new Date(log.createdAt).toLocaleString()}</span></div>) : <p className="adminEmpty">No processing logs yet.</p>}</div></section> : null}
    {view === 'thumbnails' ? <section className="adminTablePanel"><header><span className="adminBadge">Thumbnails</span><h2>Generated previews</h2></header><div className="adminTable">{thumbnails.length ? thumbnails.map((item) => <div className="adminRow" key={item.id}><div><strong>{item.file?.originalName || item.fileId}</strong><span>{item.kind} / {item.status}</span></div><span>{item.width || '-'} x {item.height || '-'}</span></div>) : <p className="adminEmpty">No thumbnails yet.</p>}</div></section> : null}
    {view === 'failures' ? <section className="adminTablePanel"><header><span className="adminBadge">Failures</span><h2>Processing failures</h2></header><div className="adminTable">{failures.length ? failures.map((failure) => <div className="adminRow" key={failure.id}><div><strong>{failure.file?.originalName || failure.fileId || 'Unknown file'}</strong><span>{failure.code || 'media_processing_failed'} / {failure.message}</span></div><button type="button" onClick={() => retry(failure.id)}>Retry</button></div>) : <p className="adminEmpty">No processing failures.</p>}</div></section> : null}
    {view === 'transforms' || view === 'previews' ? <section className="adminTablePanel"><header><span className="adminBadge">Transforms</span><h2>{view === 'previews' ? 'Generated previews' : 'Optimized assets'}</h2></header><div className="adminTable">{transforms.length ? transforms.map((item) => <div className="adminRow" key={item.id}><div><strong>{item.file?.originalName || item.fileId}</strong><span>{item.type} / {item.mimeType || 'unknown'} / {item.status}</span></div><span>{Math.round((item.sizeBytes || 0) / 1024)} KB</span></div>) : <p className="adminEmpty">No transforms yet.</p>}</div></section> : null}
    {['video', 'audio', 'documents'].includes(view) ? <section className="adminTablePanel"><header><span className="adminBadge">Media</span><h2>{view}</h2></header><div className="adminTable">{files.length ? files.map((file) => <div className="adminRow" key={file.id}><div><strong>{file.originalName}</strong><span>{file.mimeType} / {file.status} / {file.metadataRecords?.length || 0} metadata records</span></div><span>{file.width || '-'} x {file.height || '-'}</span></div>) : <p className="adminEmpty">No media files for this preview type.</p>}</div></section> : null}
  </section>;
}
