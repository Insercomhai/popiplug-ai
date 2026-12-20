import { notFound } from 'next/navigation';
import ServicePromptPage from '../../../../components/ServicePromptPage';
import { createEffects, workflowApps, titleFromId } from '../../../../lib/serviceCatalog';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const name = titleFromId(createEffects, id, 'Efeito');
  return { title: `${name} | POPIPLUG AI`, description: `Efeito de IA: ${name}.` };
}

export default async function CreateEffectPage({ params }) {
  const { id } = await params;
  const hit = createEffects.find((item) => item.id === id);
  if (!hit) notFound();

  const others = createEffects.filter((item) => item.id !== hit.id);
  const related = workflowApps.filter((app) => app.category === 'Efeito').slice(0, 6);

  const cards = [
    ...others.map((effect) => ({
      key: effect.id,
      title: effect.name,
      description: effect.description,
      tone: effect.tone,
      badge: 'Efeito',
      meta: 'Efeito',
      href: `/create/effect/${effect.id}`
    })),
    ...related.map((app) => ({
      key: app.id,
      title: app.name,
      description: 'Efeito aplicavel a qualquer clip no studio.',
      tone: app.tone,
      badge: app.category,
      meta: 'Workflow',
      href: `/workFlowAppDetail/${app.id}`
    }))
  ];

  return (
    <ServicePromptPage
      tag="Efeito"
      title={hit.name}
      description={hit.description}
      prompt={`${hit.name}: aplique o efeito com movimento natural, iluminacao coerente com a cena original e transicao suave.`}
      promptLabel={`Prompt — ${hit.name}`}
      crumb={[
        { label: 'Inicio', href: '/' },
        { label: 'Create', href: '/create/video' },
        { label: 'Effects' },
        { label: hit.name }
      ]}
      cardsTitle="Outros efeitos"
      cardsSubtitle={`${cards.length} efeitos e workflows`}
      cards={cards}
      note="Abra o studio com o prompt ja preenchido e carregue o seu clip para ver o efeito em segundos."
    />
  );
}
