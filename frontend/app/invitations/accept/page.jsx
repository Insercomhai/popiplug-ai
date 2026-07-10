'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { apiPost } from '../../../lib/api';

export default function InvitationAcceptPage() {
  const [token, setToken] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get('token') || '');
  }, []);

  const canSubmit = useMemo(() => token.trim().length > 12 && status !== 'loading', [token, status]);

  async function acceptInvite(event) {
    event.preventDefault();
    setStatus('loading');
    setMessage('');
    try {
      const result = await apiPost('/api/invitations/accept', { token: token.trim() });
      setStatus('accepted');
      setMessage(result.message || 'Invitation accepted.');
    } catch (error) {
      setStatus('error');
      setMessage(error.message);
    }
  }

  return <main className="creatorStudio"><section className="creatorHero"><div><span>Organization Invitation</span><h1>Accept invitation</h1><p>Join the workspace connected to this invitation token.</p></div><nav><Link href="/workspace">Workspaces</Link><Link href="/organizations">Organizations</Link></nav></section><section className="creatorPanel"><form className="creatorForm" onSubmit={acceptInvite}><label>Invitation token<input value={token} onChange={(event) => setToken(event.target.value)} placeholder="Paste invitation token" /></label><button type="submit" disabled={!canSubmit}>{status === 'loading' ? 'Accepting...' : 'Accept invitation'}</button></form>{message ? <p className={status === 'error' ? 'creatorError' : 'creatorSuccess'}>{message}</p> : null}{status === 'accepted' ? <Link href="/workspace">Open workspace</Link> : null}</section></main>;
}
