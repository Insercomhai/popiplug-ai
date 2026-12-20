import CommunityMasonry from '../../../components/CommunityMasonry';

export default function AppCommunityPage() {
  return (
    <div className="appPage">
      <section className="appFeatureHero">
        <span>Comunidade</span>
        <h2>Feed Masonry de imagens e vídeos gerados.</h2>
        <p>Quando as Predictions da Replicate forem concluídas, os assets aparecem aqui para inspiração e remix.</p>
      </section>
      <CommunityMasonry />
    </div>
  );
}
