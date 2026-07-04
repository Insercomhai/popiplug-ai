'use client';

import { useEffect, useState } from 'react';
import { apiGet, apiPost } from '../lib/api';

function money(cents, currency = 'USD') {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(Number(cents || 0) / 100);
}

export default function BillingWorkspace({ view = 'billing' }) {
  const [plans, setPlans] = useState([]);
  const [packages, setPackages] = useState([]);
  const [account, setAccount] = useState(null);
  const [history, setHistory] = useState(null);
  const [status, setStatus] = useState('Carregando billing...');

  useEffect(() => {
    apiGet('/api/billing/plans')
      .then((data) => {
        setPlans(data.data || []);
        setPackages(data.packages || []);
        setStatus('Planos carregados em modo sandbox.');
      })
      .catch((error) => setStatus(error.message));

    apiGet('/api/billing/account')
      .then(setAccount)
      .catch(() => null);

    apiGet('/api/billing/history')
      .then(setHistory)
      .catch(() => null);
  }, []);

  async function checkout(payload) {
    setStatus('Iniciando checkout seguro...');
    try {
      const response = await apiPost('/api/billing/checkout', payload);
      if (response.url) window.location.href = response.url;
      else setStatus('Checkout criado, mas a URL do provedor nao foi retornada.');
    } catch (error) {
      setStatus(error.message || 'Falha ao iniciar checkout.');
    }
  }

  const credits = account?.credits;

  return (
    <section className="creditSystem">
      <div className="creditHero">
        <div>
          <span className="appEyebrow">Billing PopiPlug AI</span>
          <h1>{view === 'pricing' ? 'Planos e créditos' : 'Pagamentos e créditos'}</h1>
          <p>Assinaturas, pacotes avulsos, saldo, faturas e histórico financeiro em modo sandbox.</p>
        </div>
        <div className="creditBalance">
          <strong>{credits ? credits.available.toLocaleString('pt-BR') : '--'}</strong>
          <span>créditos disponíveis</span>
        </div>
      </div>

      <div className="creditPanel">
        <span className="creditBadge">Status</span>
        <p>{status}</p>
        {!account ? <p>Entre na conta para ver saldo, histórico e iniciar checkout autenticado.</p> : null}
      </div>

      <div className="planGrid">
        {plans.map((plan) => (
          <article className="planCard" key={plan.code}>
            <span className="creditBadge">{plan.credits.toLocaleString('pt-BR')} créditos</span>
            <h2>{plan.name}</h2>
            <strong>{money(plan.priceCents, plan.currency)}<small>/{plan.interval}</small></strong>
            <p>{plan.description}</p>
            {plan.trialDays ? <p>Trial de {plan.trialDays} dias</p> : null}
            <button type="button" disabled={plan.code === 'free'} onClick={() => checkout({ mode: 'subscription', planCode: plan.code })}>
              {plan.code === 'free' ? 'Plano gratuito' : 'Assinar plano'}
            </button>
          </article>
        ))}
      </div>

      <div className="creditGrid">
        <section className="creditPanel">
          <span className="creditBadge">Comprar créditos</span>
          <h2>Pacotes avulsos</h2>
          {packages.map((pack) => (
            <div className="financeRow" key={pack.code}>
              <div><strong>{pack.name}</strong><span>{pack.credits.toLocaleString('pt-BR')} créditos</span></div>
              <strong>{money(pack.amountCents, pack.currency)}</strong>
              <button type="button" onClick={() => checkout({ mode: 'payment', packageCode: pack.code })}>Comprar</button>
            </div>
          ))}
        </section>

        <section className="creditPanel">
          <span className="creditBadge">Histórico</span>
          <h2>Créditos recentes</h2>
          {(history?.creditTransactions || []).slice(0, 8).map((item) => (
            <div className="financeRow" key={item.id}>
              <div><strong>{item.reason}</strong><span>{new Date(item.createdAt).toLocaleString('pt-BR')}</span></div>
              <strong>{item.amount}</strong>
              <span>{item.balance}</span>
            </div>
          ))}
          {!history?.creditTransactions?.length ? <p>Histórico disponível após login e movimentações reais.</p> : null}
        </section>
      </div>

      {credits && credits.available <= 0 ? (
        <div className="creditPanel">
          <span className="creditBadge">Saldo insuficiente</span>
          <h2>Compre créditos ou assine um plano</h2>
          <p>Gerações de IA ficam bloqueadas quando o saldo disponível não cobre o custo da ferramenta.</p>
        </div>
      ) : null}
    </section>
  );
}