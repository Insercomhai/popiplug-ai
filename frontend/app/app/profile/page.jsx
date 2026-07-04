import { AccountProfilePanel } from '../../../components/AccountPanels';

export default function AppProfilePage() {
  return (
    <div className="appPage">
      <section className="appFeatureHero">
        <span>Perfil</span>
        <h2>Seu perfil POPIPLUG AI.</h2>
        <p>Atualize dados da conta, e-mail, creditos e identidade usada no studio.</p>
      </section>
      <AccountProfilePanel />
    </div>
  );
}
