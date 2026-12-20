'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiDelete, apiGet, apiPost, apiPut } from '../lib/api';

const preferenceFields = [
  ['inApp', 'In-app'],
  ['email', 'Email'],
  ['jobEmails', 'Jobs'],
  ['billingEmails', 'Billing'],
  ['marketplaceEmails', 'Marketplace'],
  ['communityEmails', 'Community'],
  ['securityEmails', 'Security'],
  ['productUpdates', 'Product updates'],
  ['adminAnnouncements', 'Announcements']
];

function fmtDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString();
}

function Panel({ title, children, actions }) {
  return <section className="adminCard"><div className="adminCardHeader"><div><span className="adminBadge">Notifications</span><h2>{title}</h2></div>{actions}</div>{children}</section>;
}

function NotificationList() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState('');

  async function load() {
    setError('');
    const [list, count] = await Promise.all([apiGet('/api/notifications'), apiGet('/api/notifications/unread-count')]);
    setItems(list.items || []);
    setUnread(count.unread || 0);
  }

  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  async function read(id) {
    await apiPost(`/api/notifications/${id}/read`, {});
    await load();
  }

  async function readAll() {
    await apiPost('/api/notifications/read-all', {});
    await load();
  }

  async function remove(id) {
    await apiDelete(`/api/notifications/${id}`);
    await load();
  }

  return <Panel title="Notification center" actions={<button type="button" onClick={readAll} disabled={!unread}>Mark all read</button>}>
    {error ? <p className="adminError">{error}</p> : null}
    <p className="adminMuted">Unread notifications: {unread}</p>
    <div className="adminTable">
      {items.length ? items.map((item) => <div className="adminRow" key={item.id}>
        <div><strong>{item.title}</strong><span>{item.body || item.type}</span></div>
        <div><strong>Type</strong><span>{item.type}</span></div>
        <div><strong>Status</strong><span>{item.readAt ? 'Read' : 'Unread'}</span></div>
        <div><strong>Created</strong><span>{fmtDate(item.createdAt)}</span></div>
        <div className="adminActions"><button type="button" onClick={() => read(item.id)}>Read</button><button type="button" onClick={() => remove(item.id)}>Delete</button></div>
      </div>) : <p className="adminEmpty">No notifications yet.</p>}
    </div>
  </Panel>;
}

function Preferences() {
  const [prefs, setPrefs] = useState(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { apiGet('/api/notifications/preferences').then((data) => setPrefs(data.preferences)).catch((err) => setError(err.message)); }, []);
  if (!prefs) return <Panel title="Notification preferences">{error ? <p className="adminError">{error}</p> : <p className="adminMuted">Loading preferences...</p>}</Panel>;

  async function save() {
    const data = await apiPut('/api/notifications/preferences', prefs);
    setPrefs(data.preferences);
    setSaved(true);
  }

  return <Panel title="Notification preferences" actions={<button type="button" onClick={save}>Save</button>}>
    {saved ? <p className="adminSuccess">Preferences saved.</p> : null}
    <div className="adminGrid">
      {preferenceFields.map(([key, label]) => <label className="adminToggle" key={key}>
        <input type="checkbox" checked={Boolean(prefs[key])} disabled={key === 'securityEmails'} onChange={(event) => setPrefs({ ...prefs, [key]: event.target.checked })} />
        <span>{label}</span>
      </label>)}
    </div>
    <p className="adminMuted">Critical security emails remain enabled.</p>
  </Panel>;
}

function AdminNotifications() {
  const [logs, setLogs] = useState(null);
  const [form, setForm] = useState({ title: 'Platform update', body: 'PopiPlug AI announcement', channels: ['in_app'] });
  const [message, setMessage] = useState('');

  async function load() {
    setLogs(await apiGet('/api/admin/notifications/logs'));
  }

  useEffect(() => { load().catch((err) => setMessage(err.message)); }, []);

  async function send() {
    const result = await apiPost('/api/admin/notifications/send', form);
    setMessage(`Sent ${result.sent} notifications.`);
    await load();
  }

  const rows = [...(logs?.deliveries || []), ...(logs?.notifications || [])];
  return <Panel title="Admin notifications" actions={<button type="button" onClick={send}>Send announcement</button>}>
    {message ? <p className="adminMuted">{message}</p> : null}
    <div className="adminFormGrid">
      <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Title" />
      <textarea value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} placeholder="Message" />
    </div>
    <div className="adminTable">{rows.length ? rows.slice(0, 50).map((row, index) => <div className="adminRow" key={row.id || index}><div><strong>{row.title || row.channel || 'Log'}</strong><span>{row.body || row.status || row.type}</span></div><div><strong>Created</strong><span>{fmtDate(row.createdAt)}</span></div></div>) : <p className="adminEmpty">No notification logs returned.</p>}</div>
  </Panel>;
}

function Announcements() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title: 'PopiPlug AI update', body: 'New platform announcement.', status: 'draft', severity: 'info' });
  const [message, setMessage] = useState('');

  async function load() {
    const data = await apiGet('/api/admin/announcements');
    setItems(data.items || []);
  }

  useEffect(() => { load().catch((err) => setMessage(err.message)); }, []);

  async function create() {
    await apiPost('/api/admin/announcements', form);
    setMessage('Announcement saved.');
    await load();
  }

  return <Panel title="System announcements" actions={<button type="button" onClick={create}>Create</button>}>
    {message ? <p className="adminMuted">{message}</p> : null}
    <div className="adminFormGrid"><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /><textarea value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} /><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="draft">Draft</option><option value="published">Published</option></select></div>
    <div className="adminTable">{items.length ? items.map((item) => <div className="adminRow" key={item.id}><div><strong>{item.title}</strong><span>{item.body}</span></div><div><strong>Status</strong><span>{item.status}</span></div><div><strong>Severity</strong><span>{item.severity}</span></div></div>) : <p className="adminEmpty">No announcements yet.</p>}</div>
  </Panel>;
}

function EmailLogs() {
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState('');
  useEffect(() => { apiGet('/api/admin/email-logs').then((data) => setItems(data.items || [])).catch((err) => setMessage(err.message)); }, []);
  async function retry() {
    const result = await apiPost('/api/admin/email-logs/retry', { limit: 25 });
    setMessage(`Retry scan queued for ${result.retried} failed emails.`);
  }
  return <Panel title="Email delivery logs" actions={<button type="button" onClick={retry}>Retry failed</button>}>
    {message ? <p className="adminMuted">{message}</p> : null}
    <div className="adminTable">{items.length ? items.map((item) => <div className="adminRow" key={item.id}><div><strong>{item.subject}</strong><span>{item.templateCode || 'transactional'}</span></div><div><strong>Status</strong><span>{item.status}</span></div><div><strong>Provider</strong><span>{item.provider || '-'}</span></div><div><strong>Created</strong><span>{fmtDate(item.createdAt)}</span></div></div>) : <p className="adminEmpty">No email logs yet.</p>}</div>
  </Panel>;
}

export default function NotificationsCenter({ mode = 'center' }) {
  const content = useMemo(() => {
    if (mode === 'preferences') return <Preferences />;
    if (mode === 'admin') return <AdminNotifications />;
    if (mode === 'announcements') return <Announcements />;
    if (mode === 'email-logs') return <EmailLogs />;
    return <NotificationList />;
  }, [mode]);

  return <main className="adminWorkspace"><div className="adminHero"><span className="adminBadge">Communication</span><h1>Notifications</h1><p>In-app, email and real-time communication center for PopiPlug AI.</p></div>{content}</main>;
}
