'use client';

import { useMemo, useState } from 'react';

const plans = [
  { id: 'starter', name: 'Starter', price: '$9', credits: 1200, features: ['Imagem IA', 'Prompt Studio', 'Historico basico'] },
  { id: 'creator', name: 'Creator', price: '$29', credits: 6000, features: ['Video IA', 'Avatar IA', 'Fila rapida'] },
  { id: 'studio', name: 'Studio', price: '$79', credits: 22000, features: ['Equipe', 'Marketplace premium', 'Suporte prioritario'] }
];

const transactions = [
  { id: 't1', date: 'Hoje', type: 'Uso', description: 'Text to Video · Kling', amount: '-180 créditos', status: 'Concluido' },
  { id: 't2', date: 'Ontem', type: 'Compra', description: 'Pacote Creator', amount: '+6000 créditos', status: 'Pago' },
  { id: 't3', date: 'Esta semana', type: 'Cupom', description: 'POPILAUNCH', amount: '+500 créditos', status: 'Aplicado' }
];

const coupons = [
  { code: 'POPILAUNCH', value: '500 créditos', status: 'Ativo' },
  { code: 'CREATOR30', value: '30% off', status: 'Campanha' },
  { code: 'STUDIOPLUS', value: 'Fila premium', status: 'Premium' }
];

const views = [
  { id: 'credits', label: 'Créditos' },
  { id: 'plans', label: 'Planos' },
  { id: 'subscriptions', label: 'Assinaturas' },
  { id: 'payments', label: 'Pagamentos' },
  { id: 'finance', label: 'Histórico financeiro' },
  { id: 'coupons', label: 'Cupons' }
];

export default function CreditSystem({ view = 'credits' }) {
  const [activeView, setActiveView] = useState(view);
  const [coupon, setCoupon] = useState('');
  const balance = 8420;
  const used = 3580;
  const total = balance + used;
  const usage = useMemo(() => Math.round((used / total) * 100), [used, total]);

  return (
    <section className="creditSystem">
      <div className="creditHero">
        <div>
          <span className="appEyebrow">Sistema de Créditos</span>
          <h1>Créditos</h1>
          <p>Gerencie créditos, planos, assinaturas, pagamentos, histórico financeiro e cupons do PopiPlug AI.</p>
        </div>
        <div className="creditBalance">
          <strong>{balance.toLocaleString('pt-BR')}</strong>
          <span>créditos disponíveis</span>
        </div>
      </div>

      <div className="creditTabs">
        {views.map((item) => (
          <button className={activeView === item.id ? 'isActive' : ''} type="button" key={item.id} onClick={() => setActiveView(item.id)}>{item.label}</button>
        ))}
      </div>

      {activeView === 'credits' ? (
        <div className="creditGrid">
          <section className="creditPanel">
            <span className="creditBadge">Saldo</span>
            <h2>Uso de créditos</h2>
            <div className="creditMeter"><span style={{ width: `${usage}%` }} /></div>
            <div className="creditStats">
              <div><strong>{balance}</strong><span>Disponíveis</span></div>
              <div><strong>{used}</strong><span>Usados</span></div>
              <div><strong>{usage}%</strong><span>Consumo</span></div>
            </div>
          </section>
          <section className="creditPanel">
            <span className="creditBadge">Custos</span>
            <h2>Estimativa por módulo</h2>
            {['Imagem IA: 8-40 créditos', 'Video IA: 90-240 créditos', 'Avatar IA: 60-180 créditos', 'Voice IA: 12-80 créditos'].map((item) => <p key={item}>{item}</p>)}
          </section>
        </div>
      ) : null}

      {activeView === 'plans' ? (
        <div className="planGrid">
          {plans.map((plan) => (
            <article className="planCard" key={plan.id}>
              <span className="creditBadge">{plan.credits.toLocaleString('pt-BR')} créditos</span>
              <h2>{plan.name}</h2>
              <strong>{plan.price}<small>/mês</small></strong>
              {plan.features.map((feature) => <p key={feature}>{feature}</p>)}
              <button type="button">Selecionar plano</button>
            </article>
          ))}
        </div>
      ) : null}

      {activeView === 'subscriptions' ? (
        <div className="creditPanel">
          <span className="creditBadge">Assinatura atual</span>
          <h2>Creator</h2>
          <p>Status: ativa</p>
          <p>Renovação: proximo ciclo mensal</p>
          <p>Benefícios: 6000 créditos, fila rápida, modelos premium.</p>
          <div className="creditActions"><button type="button">Alterar plano</button><button type="button">Cancelar renovação</button></div>
        </div>
      ) : null}

      {activeView === 'payments' ? (
        <div className="creditPanel">
          <span className="creditBadge">Pagamentos</span>
          <h2>Métodos e cobranças</h2>
          <div className="paymentMethods">
            <div><strong>Cartão principal</strong><span>Visa final 4242</span></div>
            <div><strong>Faturamento</strong><span>Mensal automático</span></div>
            <div><strong>Notas fiscais</strong><span>Disponíveis no histórico</span></div>
          </div>
        </div>
      ) : null}

      {activeView === 'finance' ? (
        <div className="creditPanel">
          <span className="creditBadge">Histórico financeiro</span>
          <h2>Transações</h2>
          {transactions.map((item) => (
            <div className="financeRow" key={item.id}>
              <div><strong>{item.description}</strong><span>{item.date} · {item.type}</span></div>
              <strong>{item.amount}</strong>
              <span>{item.status}</span>
            </div>
          ))}
        </div>
      ) : null}

      {activeView === 'coupons' ? (
        <div className="creditGrid">
          <section className="creditPanel">
            <span className="creditBadge">Aplicar cupom</span>
            <h2>Cupons</h2>
            <div className="couponForm"><input value={coupon} onChange={(event) => setCoupon(event.target.value)} placeholder="Digite o cupom" /><button type="button">Aplicar</button></div>
          </section>
          <section className="creditPanel">
            <span className="creditBadge">Disponíveis</span>
            <h2>Campanhas</h2>
            {coupons.map((item) => <div className="couponRow" key={item.code}><strong>{item.code}</strong><span>{item.value}</span><small>{item.status}</small></div>)}
          </section>
        </div>
      ) : null}
    </section>
  );
}
