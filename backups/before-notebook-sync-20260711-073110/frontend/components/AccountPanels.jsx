'use client';

import { useEffect, useState } from 'react';
import { appConfig } from '../lib/config';

function authHeaders() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('popiplug_token') : '';
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

async function authFetch(path, options = {}) {
  const response = await fetch(`${appConfig.apiUrl}/api/auth${path}`, { ...options, headers: { ...authHeaders(), ...(options.headers || {}) }, cache: 'no-store' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.error || `Erro ${response.status}`);
  return data;
}

export function AccountProfilePanel() {
  const [profile, setProfile] = useState({ name: '', email: '', username: '', avatarUrl: '', locale: 'pt-BR', timezone: 'America/Sao_Paulo', theme: 'system' });
  const [status, setStatus] = useState('');

  useEffect(() => {
    authFetch('/profile').then((data) => setProfile((current) => ({ ...current, ...data.user }))).catch(() => {
      try { setProfile((current) => ({ ...current, ...JSON.parse(localStorage.getItem('popiplug_user') || '{}') })); } catch {}
    });
  }, []);

  async function save(event) {
    event.preventDefault();
    setStatus('Salvando...');
    try {
      const data = await authFetch('/profile', { method: 'PATCH', body: JSON.stringify(profile) });
      localStorage.setItem('popiplug_user', JSON.stringify(data.user));
      setStatus('Perfil atualizado.');
    } catch (error) { setStatus(error.message || 'Nao foi possivel salvar o perfil.'); }
  }

  return (
    <form className="appSettingsPanel" onSubmit={save}>
      <label>Nome<input value={profile.name || ''} onChange={(event) => setProfile({ ...profile, name: event.target.value })} placeholder="Seu nome" /></label>
      <label>E-mail<input value={profile.email || ''} disabled type="email" /></label>
      <label>Username<input value={profile.username || ''} onChange={(event) => setProfile({ ...profile, username: event.target.value })} placeholder="popiplug_user" /></label>
      <label>Foto de perfil<input value={profile.avatarUrl || ''} onChange={(event) => setProfile({ ...profile, avatarUrl: event.target.value })} placeholder="https://..." /></label>
      <label>Timezone<input value={profile.timezone || ''} onChange={(event) => setProfile({ ...profile, timezone: event.target.value })} placeholder="America/Sao_Paulo" /></label>
      <label>Idioma<select value={profile.locale || 'pt-BR'} onChange={(event) => setProfile({ ...profile, locale: event.target.value })}><option value="pt-BR">Portugues</option><option value="en-US">English</option><option value="es-ES">Espanol</option></select></label>
      <label>Tema<select value={profile.theme || 'system'} onChange={(event) => setProfile({ ...profile, theme: event.target.value })}><option value="system">Sistema</option><option value="light">Claro</option><option value="dark">Escuro</option></select></label>
      <button type="submit">Salvar perfil</button>
      {status ? <p className="appPanelStatus">{status}</p> : null}
    </form>
  );
}

export function AccountSessionsPanel() {
  const [sessions, setSessions] = useState([]);
  const [loginHistory, setLoginHistory] = useState([]);
  const [status, setStatus] = useState('');

  function load() {
    authFetch('/sessions').then((data) => { setSessions(data.sessions || []); setLoginHistory(data.loginHistory || []); }).catch(() => setStatus('Nao foi possivel carregar sessoes.'));
  }

  useEffect(() => { load(); }, []);

  async function revoke(id) {
    setStatus('Revogando sessao...');
    try { await authFetch(`/sessions/${id}`, { method: 'DELETE' }); load(); setStatus('Sessao revogada.'); } catch { setStatus('Nao foi possivel revogar a sessao.'); }
  }

  async function logoutAll() {
    setStatus('Encerrando todas as sessoes...');
    try {
      await authFetch('/logout-all', { method: 'POST', body: JSON.stringify({}) });
      localStorage.removeItem('popiplug_token');
      localStorage.removeItem('popiplug_refresh_token');
      setStatus('Todas as sessoes foram encerradas.');
    } catch (error) { setStatus(error.message || 'Nao foi possivel encerrar sessoes.'); }
  }

  return (
    <section className="appSettingsPanel">
      <button type="button" onClick={logoutAll}>Encerrar todas as sessoes</button>
      <div className="accountList">
        {sessions.map((session) => <article key={session.id}><strong>{session.label}</strong><span>{session.device}</span><small>{session.ip} · {new Date(session.lastActiveAt).toLocaleString('pt-BR')}</small><button type="button" onClick={() => revoke(session.id)} disabled={session.current || session.revokedAt}>Revogar</button></article>)}
        {sessions.length === 0 ? <p>Nenhuma sessao encontrada.</p> : null}
      </div>
      <h3>Historico de login</h3>
      <div className="accountList">{loginHistory.slice(0, 8).map((item) => <article key={item.id}><strong>{item.status}</strong><span>{item.reason || 'login'}</span><small>{new Date(item.createdAt).toLocaleString('pt-BR')}</small></article>)}</div>
      {status ? <p className="appPanelStatus">{status}</p> : null}
    </section>
  );
}

export function AccountDevicesPanel() {
  const [devices, setDevices] = useState([]);
  const [status, setStatus] = useState('');

  function load() { authFetch('/devices').then((data) => setDevices(data.devices || [])).catch((error) => setStatus(error.message)); }
  useEffect(() => { load(); }, []);

  async function remove(id) {
    setStatus('Removendo dispositivo...');
    try { await authFetch(`/devices/${id}`, { method: 'DELETE' }); load(); setStatus('Dispositivo removido e sessoes encerradas.'); } catch (error) { setStatus(error.message || 'Nao foi possivel remover dispositivo.'); }
  }

  return (
    <section className="appSettingsPanel">
      <span className="appEyebrow">Security Center</span>
      <h1>Dispositivos conectados</h1>
      <div className="accountList">
        {devices.map((device) => <article key={device.id}><strong>{device.label || `${device.browser || 'Browser'} on ${device.os || 'OS'}`}</strong><span>{device.browser || 'Unknown'} · {device.os || 'Unknown'} · {device.ipAddress || 'IP desconhecido'}</span><small>{device.country || 'Pais nao detectado'} · {device.status} · {new Date(device.lastSeenAt).toLocaleString('pt-BR')}</small><button type="button" onClick={() => remove(device.id)} disabled={device.status === 'removed'}>Remover</button></article>)}
        {devices.length === 0 ? <p>Nenhum dispositivo encontrado.</p> : null}
      </div>
      {status ? <p className="appPanelStatus">{status}</p> : null}
    </section>
  );
}

export function AccountSecurityPanel() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [twoFactor, setTwoFactor] = useState(null);
  const [code, setCode] = useState('');
  const [disablePassword, setDisablePassword] = useState('');
  const [status, setStatus] = useState('');

  async function changePassword(event) {
    event.preventDefault();
    setStatus('Atualizando senha...');
    try { const data = await authFetch('/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }); setCurrentPassword(''); setNewPassword(''); setStatus(data.message || 'Senha alterada.'); } catch (error) { setStatus(error.message || 'Nao foi possivel alterar a senha.'); }
  }

  async function setup2fa() { setStatus('Criando 2FA...'); try { setTwoFactor(await authFetch('/2fa/setup', { method: 'POST', body: JSON.stringify({}) })); setStatus('Escaneie o QR/otpauth e confirme o codigo.'); } catch (error) { setStatus(error.message); } }
  async function verify2fa() { try { await authFetch('/2fa/verify', { method: 'POST', body: JSON.stringify({ code }) }); setStatus('2FA ativado.'); } catch (error) { setStatus(error.message); } }
  async function disable2fa() { try { await authFetch('/2fa/disable', { method: 'POST', body: JSON.stringify({ password: disablePassword }) }); setStatus('2FA desativado.'); } catch (error) { setStatus(error.message); } }
  async function sendVerification() { setStatus('Solicitando verificacao...'); try { const data = await authFetch('/resend-verification', { method: 'POST', body: JSON.stringify({}) }); setStatus(data.message || 'Verificacao solicitada.'); } catch (error) { setStatus(error.message); } }

  return (
    <form className="appSettingsPanel" onSubmit={changePassword}>
      <label>Senha atual<input value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} type="password" autoComplete="current-password" /></label>
      <label>Nova senha<input value={newPassword} onChange={(event) => setNewPassword(event.target.value)} type="password" autoComplete="new-password" /></label>
      <button type="submit">Alterar senha</button>
      <button type="button" className="ghost" onClick={sendVerification}>Enviar verificacao de e-mail</button>
      <button type="button" className="ghost" onClick={setup2fa}>Configurar 2FA</button>
      {twoFactor ? <div className="accountList"><article><strong>Secret TOTP</strong><span>{twoFactor.secret}</span><small>{twoFactor.otpauthUrl}</small></article><label>Codigo 2FA<input value={code} onChange={(event) => setCode(event.target.value)} /></label><button type="button" onClick={verify2fa}>Ativar 2FA</button></div> : null}
      <label>Senha para desativar 2FA<input value={disablePassword} onChange={(event) => setDisablePassword(event.target.value)} type="password" /></label>
      <button type="button" className="ghost" onClick={disable2fa}>Desativar 2FA</button>
      {status ? <p className="appPanelStatus">{status}</p> : null}
    </form>
  );
}

export function AccountPreferencesPanel() {
  const [prefs, setPrefs] = useState({ notifications: true, privacy: 'standard', marketing: false });
  const [status, setStatus] = useState('');
  async function save(event) { event.preventDefault(); try { const data = await authFetch('/profile', { method: 'PATCH', body: JSON.stringify({ preferences: prefs }) }); localStorage.setItem('popiplug_user', JSON.stringify(data.user)); setStatus('Preferencias salvas.'); } catch (error) { setStatus(error.message); } }
  return <form className="appSettingsPanel" onSubmit={save}><label><input type="checkbox" checked={prefs.notifications} onChange={(event) => setPrefs({ ...prefs, notifications: event.target.checked })} /> Notificacoes</label><label>Privacidade<select value={prefs.privacy} onChange={(event) => setPrefs({ ...prefs, privacy: event.target.value })}><option value="standard">Padrao</option><option value="private">Privado</option><option value="public">Publico</option></select></label><label><input type="checkbox" checked={prefs.marketing} onChange={(event) => setPrefs({ ...prefs, marketing: event.target.checked })} /> Comunicacoes promocionais</label><button type="submit">Salvar preferencias</button>{status ? <p className="appPanelStatus">{status}</p> : null}</form>;
}