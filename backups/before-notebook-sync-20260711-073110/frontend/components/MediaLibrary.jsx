'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost } from '../lib/api';
import { appConfig } from '../lib/config';

function token() { return typeof window !== 'undefined' ? localStorage.getItem('popiplug_token') : ''; }

function bestThumbnail(file) {
  const thumbnails = file.thumbnails || [];
  return thumbnails.find((item) => item.kind === 'small' && item.status === 'ready') || thumbnails.find((item) => item.status === 'ready') || thumbnails[0] || null;
}

function processingStatus(file) {
  return file.metadata?.processing?.status || file.processingJobs?.[0]?.status || file.status || 'unknown';
}

export default function MediaLibrary({ view = 'files', admin = false }) {
  const [data, setData] = useState({ files: [], folders: [], usage: null });
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const files = useMemo(() => data.files || [], [data]);
  async function load() {
    setError('');
    try {
      const suffix = view === 'trash' ? '?trash=true' : view === 'generated' ? '?kind=generated' : view === 'favorites' ? '' : '';
      const [fileData, folderData, usageData] = await Promise.all([apiGet(`/api/media/files${suffix}`), apiGet('/api/media/folders'), apiGet('/api/media/usage')]);
      setData({ files: fileData.files || [], folders: folderData.folders || [], usage: usageData.usage });
    } catch (err) { setError(err.message); }
  }
  async function uploadFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('visibility', 'private');
      form.append('kind', view === 'generated' ? 'generated' : 'upload');
      const response = await fetch(`${appConfig.apiUrl}/api/media/upload`, { method: 'POST', headers: token() ? { Authorization: `Bearer ${token()}` } : {}, body: form });
      if (!response.ok) throw new Error('Upload failed');
      await load();
    } catch (err) { setError(err.message); } finally { setUploading(false); }
  }
  async function download(id) {
    const result = await apiPost(`/api/media/files/${id}/download-url`, {});
    window.open(`${appConfig.apiUrl}${result.url}`, '_blank');
  }
  async function createFolder() {
    await apiPost('/api/media/folders', { name: 'New folder', visibility: 'private' });
    await load();
  }
  useEffect(() => { load(); }, [view]);
  return <section className="adminPanel">
    <div className="adminHero"><div><span className="appEyebrow">Media</span><h1>{admin ? 'Storage admin' : 'Media library'}</h1><p>Secure files, folders, tags, previews, private visibility and signed downloads.</p></div><div className="adminHeroStats"><div><strong>{files.length}</strong><span>Files</span></div><div><strong>{data.folders?.length || 0}</strong><span>Folders</span></div><div><strong>{Math.round((data.usage?.bytes || 0) / 1024 / 1024)}</strong><span>MB</span></div></div></div>
    <div className="adminActions"><label className="ghost">Upload<input type="file" onChange={uploadFile} disabled={uploading} hidden /></label><button type="button" onClick={createFolder}>New folder</button></div>
    {error ? <section className="adminTablePanel"><p>{error}</p></section> : null}
    <section className="adminTablePanel"><header><span className="adminBadge">Files</span><h2>{view}</h2></header><div className="adminTable">{files.length ? files.map((file) => {
      const thumb = bestThumbnail(file);
      const status = processingStatus(file);
      return <div className="adminRow" key={file.id}><div><strong>{file.originalName}</strong><span>{file.mimeType} / {file.visibility} / {status}</span><span>{file.width || '-'} x {file.height || '-'} / {Math.round(file.sizeBytes / 1024)} KB / {file.thumbnails?.length || 0} thumbnails</span></div><span>{thumb ? thumb.kind : 'no preview'}</span><button type="button" onClick={() => download(file.id)}>Download</button></div>;
    }) : <p className="adminEmpty">No media files yet.</p>}</div></section>
  </section>;
}