import { AccountSecurityPanel } from '../../../components/AccountPanels';

export default function AppSecurityPage() {
  return (
    <div className="appPage">
      <section className="appFeatureHero">
        <span>Seguranca</span>
        <h2>Senha e verificacao da conta.</h2>
        <p>Altere sua senha e solicite verificacao de e-mail para proteger o workspace.</p>
      </section>
      <AccountSecurityPanel />
    </div>
  );
}
