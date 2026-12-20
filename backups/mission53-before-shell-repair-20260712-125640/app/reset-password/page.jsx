'use client';

import { useEffect, useState } from 'react';
import { appConfig } from '../../lib/config';

export default function ResetPasswordPage() {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get('token') || '');
  }, []);

  async function submit(event) {
    event.preventDefault();
    setStatus('Atualizando senha...');
    try {
      const response = await fetch(`${appConfig.apiUrl}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Nao foi possivel redefinir a senha.');
      setStatus(data.message || 'Senha redefinida.');
    } catch (error) {
      setStatus(error.message || 'Nao foi possivel redefinir a senha.');
    }
  }

  return (
    <main className="authSimplePage">
      <form className="appSettingsPanel" onSubmit={submit}>
        <span className="appEyebrow">Seguranca da conta</span>
        <h1>Redefinir senha</h1>
        <label>Token<input value={token} onChange={(event) => setToken(event.target.value)} required /></label>
        <label>Nova senha<input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required /></label>
        <button type="submit">Redefinir senha</button>
        {status ? <p className="appPanelStatus">{status}</p> : null}
      </form>
    </main>
  );
}