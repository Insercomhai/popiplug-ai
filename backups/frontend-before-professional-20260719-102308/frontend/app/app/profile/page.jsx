export default function AppProfilePage() {
  return (
    <div className="appPage">
      <section className="appFeatureHero">
        <span>Perfil</span>
        <h2>Seu perfil POPIPLUG AI.</h2>
        <p>Dados da conta, créditos, plano atual e histórico de criação ficam organizados aqui.</p>
      </section>
      <section className="appSettingsPanel">
        <label>Nome<input placeholder="Seu nome" /></label>
        <label>E-mail<input placeholder="name@email.com" /></label>
        <button type="button">Salvar perfil</button>
      </section>
    </div>
  );
}
