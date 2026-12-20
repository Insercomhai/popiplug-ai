'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { appConfig } from '../lib/config';

const dashboardTabs = [
  ['overview', 'Painel', '/app'],
  ['credits', 'Creditos', '/app/credits'],
  ['history', 'Historico', '/app/history'],
  ['favorites', 'Favoritos', '/app/favorites'],
  ['collections', 'Colecoes', '/app/collections'],
  ['projects', 'Projetos', '/app/projects'],
  ['downloads', 'Downloads', '/app/downloads'],
  ['recent', 'Recentes', '/app/recent'],
  ['running', 'Em andamento', '/app/running']
];

const fallbackJobs = [
  { id: 'job-1', type: 'image', status: 'completed', prompt: 'Retrato editorial neon', progress: 100, createdAt: '2026-07-03T10:00:00Z' },
  { id: 'job-2', type: 'video', status: 'processing', prompt: 'Produto girando em fundo premium', progress: 64, createdAt: '2026-07-03T10:20:00Z' },
  { id: 'job-3', type: 'avatar', status: 'queued', prompt: 'Apresentador para campanha UGC', progress: 12, createdAt: '2026-07-03T10:35:00Z' }
];

const fallbackProjects = [
  { id: 'project-1', title: 'Campanha Fashion Drop', type: 'image', status: 'active', updatedAt: '2026-07-03T10:30:00Z' },
  { id: 'project-2', title: 'Videos Produto Julho', type: 'video', status: 'draft', updatedAt: '2026-07-02T19:00:00Z' },
  { id: 'project-3', title: 'Avatares Suporte', type: 'avatar', status: 'active', updatedAt: '2026-07-01T15:00:00Z' }
];

const favorites = ['Flux editorial portrait', 'Kling product reveal', 'Avatar UGC script', 'ControlNet architecture'];
const collections = ['Campanhas', 'Produtos', 'Personagens', 'Social clips'];
const downloads = ['portrait-pack.zip', 'product-video.mp4', 'avatar-script.srt'];

function authHeaders() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('popiplug_token') : '';
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function fmtDate(value) {
  try {
    return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));
  } catch {
    return 'Agora';
  }
}

function metricCards(jobs, projects, user) {
  const running = jobs.filter((job) => !['completed', 'failed'].includes(job.status)).length;
  return [
    ['Creditos', user?.credits ?? 30, 'Saldo disponivel para geracoes'],
    ['Projetos', projects.length, 'Workspaces criativos ativos'],
    ['Historico', jobs.length, 'Trabalhos registrados'],
    ['Em andamento', running, 'Jobs em fila ou processamento']
  ];
}

export default function UserDashboard({ view = 'overview' }) {
  const [jobs, setJobs] = useState(fallbackJobs);
  const [projects, setProjects] = useState(fallbackProjects);
  const [creditHistory, setCreditHistory] = useState([]);
  const [user, setUser] = useState(null);

  useEffect(() => {
    try {
      setUser(JSON.parse(localStorage.getItem('popiplug_user') || 'null'));
    } catch {}

    fetch(`${appConfig.apiUrl}/jobs`, { headers: authHeaders(), cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => Array.isArray(payload?.data) && setJobs(payload.data))
      .catch(() => {});

    fetch(`${appConfig.apiUrl}/projects`, { headers: authHeaders(), cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => Array.isArray(payload?.data) && setProjects(payload.data.length ? payload.data : fallbackProjects))
      .catch(() => {});

    fetch(`${appConfig.apiUrl}/billing/credits/history`, { headers: authHeaders(), cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => Array.isArray(payload?.data) && setCreditHistory(payload.data))
      .catch(() => {});
  }, []);

  const metrics = useMemo(() => metricCards(jobs, projects, user), [jobs, projects, user]);
  const runningJobs = jobs.filter((job) => !['completed', 'failed'].includes(job.status));
  const recentJobs = [...jobs].slice(0, 8);

  return (
    <main className="userDashboardV2">
      <section className="userDashboardHero">
        <div>
          <span>POPIPLUG AI DASHBOARD</span>
          <h2>{dashboardTabs.find(([key]) => key === view)?.[1] || 'Painel'}</h2>
          <p>Controle creditos, historico, favoritos, colecoes, projetos, downloads e trabalhos em uma unica tela.</p>
        </div>
        <Link href="/app/image">Criar imagem</Link>
      </section>

      <nav className="userDashboardTabs" aria-label="Dashboard sections">
        {dashboardTabs.map(([key, label, href]) => <Link className={view === key ? 'active' : ''} href={href} key={key}>{label}</Link>)}
      </nav>

      {(view === 'overview' || view === 'credits') ? (
        <section className="userMetricGrid">
          {metrics.map(([label, value, text]) => <article key={label}><span>{label}</span><strong>{value}</strong><p>{text}</p></article>)}
        </section>
      ) : null}

      {view === 'credits' ? (
        <section className="dashboardPanel"><h3>Historico de creditos</h3>{creditHistory.length ? creditHistory.map((item) => <article className="dashboardRow" key={item.id}><strong>{item.reason}</strong><span>{item.amount} creditos</span><small>{fmtDate(item.createdAt)}</small></article>) : <p>Nenhum movimento de creditos encontrado.</p>}</section>
      ) : null}

      {(view === 'overview' || view === 'running') ? (
        <section className="dashboardPanel"><h3>Trabalhos em andamento</h3>{runningJobs.length ? runningJobs.map((job) => <article className="dashboardJob" key={job.id}><div><strong>{job.prompt || job.type}</strong><span>{job.status}</span></div><progress value={job.progress || 0} max="100" /></article>) : <p>Nenhum trabalho em andamento.</p>}</section>
      ) : null}

      {(view === 'overview' || view === 'recent' || view === 'history') ? (
        <section className="dashboardPanel"><h3>{view === 'history' ? 'Historico completo' : 'Trabalhos recentes'}</h3>{recentJobs.map((job) => <article className="dashboardRow" key={job.id}><strong>{job.prompt || job.type}</strong><span>{job.status}</span><small>{fmtDate(job.createdAt)}</small></article>)}</section>
      ) : null}

      {(view === 'overview' || view === 'projects') ? (
        <section className="dashboardPanel"><h3>Projetos</h3>{projects.map((project) => <article className="dashboardRow" key={project.id}><strong>{project.title}</strong><span>{project.type} / {project.status}</span><small>{fmtDate(project.updatedAt || project.createdAt)}</small></article>)}</section>
      ) : null}

      {view === 'favorites' ? <ListPanel title="Favoritos" items={favorites} action="Abrir favorito" /> : null}
      {view === 'collections' ? <ListPanel title="Colecoes" items={collections} action="Ver colecao" /> : null}
      {view === 'downloads' ? <ListPanel title="Downloads" items={downloads} action="Baixar" /> : null}
    </main>
  );
}

function ListPanel({ title, items, action }) {
  return <section className="dashboardPanel"><h3>{title}</h3>{items.map((item) => <article className="dashboardRow" key={item}><strong>{item}</strong><span>Pronto</span><button type="button">{action}</button></article>)}</section>;
}
