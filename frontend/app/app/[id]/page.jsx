import { notFound } from 'next/navigation';
import ServicePromptPage from '../../../components/ServicePromptPage';
import { appTemplates } from '../../../lib/serviceCatalog';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const app = appTemplates.find((item) => item.id === id);
  return {
    title: app ? `${app.name} | POPIPLUG AI` : 'App | POPIPLUG AI',
    description: app ? `${app.name} — app de criacao com IA no studio POPIPLUG AI.` : 'App de criacao com IA.'
  };
}

export default async function AppDetailPage({ params }) {
  const { id } = await params;
  const app = appTemplates.find((item) => item.id === id);
  if (!app) notFound();

  const others = appTemplates.filter((item) => item.id !== app.id);

  return (
    <ServicePromptPage
      tag="App"
      title={app.name}
      description="App de criacao com IA com os passos ja encadeados — so precisa de carregar o seu material."
      prompt={`${app.name}: aplique o fluxo completo sobre o material carregado, preservando a identidade visual e devolvendo o resultado em alta definicao.`}
      promptLabel={`Prompt — ${app.name}`}
      crumb={[{ label: 'Inicio', href: '/' }, { label: 'Apps', href: '/apps' }, { label: app.name }]}
      cardsTitle="Outros apps"
      cardsSubtitle={`${others.length} apps da comunidade`}
      cards={others.map((item) => ({
        key: item.id,
        title: item.name,
        description: 'App de IA com fluxo pre-configurado.',
        tone: item.tone,
        badge: 'App',
        meta: 'Studio',
        href: `/app/${item.id}`
      }))}
      note="Cada app guarda os seus parametros — ao reabrir, o prompt anterior e reaplicado automaticamente."
    />
  );
}
