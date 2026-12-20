export default function AppSettingsPage() {
  return (
    <div className="appPage">
      <section className="appFeatureHero">
        <span>Configuracoes</span>
        <h2>Workspace, API e segurança.</h2>
        <p>Prepare chaves, limites, webhooks e preferências para operação profissional.</p>
      </section>
      <section className="appSettingsPanel">
        <label>Nome do workspace<input defaultValue="POPIPLUG AI Studio" /></label>
        <label>Webhook de resultado<input placeholder="https://..." /></label>
        <label>Limite de upload<input defaultValue="1000 MB" /></label>
        <button type="button">Salvar configuracoes</button>
      </section>
    </div>
  );
}
