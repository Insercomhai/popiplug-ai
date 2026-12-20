const plans = [
  ['Free', '$0', 'Teste a plataforma com créditos iniciais.'],
  ['Pro', '$21', 'Unlimited Mode, fila rápida e modelos premium.'],
  ['Business', '$174', 'Equipes, campanhas e maior concorrência.'],
  ['Enterprise', 'Vamos conversar', 'API, suporte dedicado e segurança avançada.']
];

export default function AppVipPage() {
  return (
    <div className="appPage">
      <section className="appFeatureHero">
        <span>Assinatura VIP</span>
        <h2>Mais velocidade, créditos e produção sem travar.</h2>
        <p>Planos preparados para criadores, equipes e empresas que usam IA todos os dias.</p>
      </section>
      <section className="appPlansGrid">
        {plans.map(([name, price, detail]) => (
          <article key={name}>
            <span>{name}</span>
            <strong>{price}</strong>
            <p>{detail}</p>
            <button type="button">{name === 'Enterprise' ? 'Falar com vendas' : 'Assinar agora'}</button>
          </article>
        ))}
      </section>
    </div>
  );
}
