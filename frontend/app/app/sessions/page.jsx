import { AccountSessionsPanel } from '../../../components/AccountPanels';

export default function AppSessionsPage() {
  return (
    <div className="appPage">
      <section className="appFeatureHero">
        <span>Sessoes</span>
        <h2>Dispositivos conectados.</h2>
        <p>Revise sessoes ativas e encerre acessos que nao reconhece.</p>
      </section>
      <AccountSessionsPanel />
    </div>
  );
}
