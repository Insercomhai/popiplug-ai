'use client';

import { useEffect, useState } from 'react';
import { apiGet, apiPost } from '../lib/api';

export default function ImageWorkerAdmin({ section = 'workers' }) {
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [failures, setFailures] = useState([]);
  const [error, setError] = useState('');

  async function load() {
    const statsData = await apiGet('/api/image/admin/workers');
    setStats(statsData.workers || null);
    if (section === 'processing' || section === 'workers') setLogs((await apiGet('/api/image/admin/processing')).logs || []);
    if (section === 'failures' || section === 'workers') setFailures((await apiGet('/api/image/admin/failures')).failures || []);
  }

  useEffect(() => { load().catch((err) => setError(err.message)); }, [section]);

  async function retry(id) {
    await apiPost(`/api/image/admin/failures/${id}/retry`, {});
    await load();
  }

  return <main className="imageEnginePage">
    <section className="imageEngineHero"><span>Image Worker</span><h1>Processing pipeline</h1><p>Finalize image outputs into media assets, thumbnails, history, dashboard, community and marketplace-ready records.</p></section>
    {error ? <p className="modelHubError">{error}</p> : null}
    {stats ? <div className="adminGrid"><section className="adminCard"><span className="adminBadge">Processed</span><strong>{stats.processed}</strong></section><section className="adminCard"><span className="adminBadge">Pending</span><strong>{stats.pending}</strong></section><section className="adminCard"><span className="adminBadge">Failures</span><strong>{stats.failures}</strong></section><section className="adminCard"><span className="adminBadge">Logs</span><strong>{stats.logs}</strong></section></div> : null}
    {(section === 'processing' || section === 'workers') ? <section className="imageEnginePanel"><header><span>Logs</span><h2>Worker events</h2></header><div className="adminTable">{logs.map((log) => <div className="adminRow" key={log.id}><div><strong>Event</strong><span>{log.event}</span></div><div><strong>Level</strong><span>{log.level}</span></div><div><strong>Job</strong><span>{log.jobId || '-'}</span></div><div><strong>Message</strong><span>{log.message || '-'}</span></div></div>)}</div></section> : null}
    {(section === 'failures' || section === 'workers') ? <section className="imageEnginePanel"><header><span>Failures</span><h2>Processing failures</h2></header><div className="adminTable">{failures.map((failure) => <div className="adminRow" key={failure.id}><div><strong>Code</strong><span>{failure.code || 'failed'}</span></div><div><strong>Job</strong><span>{failure.jobId || '-'}</span></div><div><strong>Message</strong><span>{failure.message}</span></div><button type="button" onClick={() => retry(failure.id)}>Retry</button></div>)}</div></section> : null}
  </main>;
}
