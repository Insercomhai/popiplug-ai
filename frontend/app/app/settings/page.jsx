import { AccountSecurityPanel, AccountSessionsPanel } from '../../../components/AccountPanels';

export default function AppSettingsPage() {
  return (
    <div className="appPage">
      <section className="appFeatureHero">
        <span>Configuracoes</span>
        <h2>Workspace, API e seguranca.</h2>
        <p>Prepare chaves, limites, webhooks, sessoes e preferencias para operacao profissional.</p>
      </section>
      <section className="appSettingsPanel">
        <label>Nome do workspace<input defaultValue="POPIPLUG AI Studio" /></label>
        <label>Webhook de resultado<input placeholder="https://..." /></label>
        <label>Limite de upload<input defaultValue="1000 MB" /></label>
        <button type="button">Salvar configuracoes</button>
      </section>
      <AccountSecurityPanel />
      <AccountSessionsPanel />
    </div>
  );
}
