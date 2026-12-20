import { notFound } from 'next/navigation';
import ServicePromptPage from '../../../components/ServicePromptPage';
import { aiTools, findBy } from '../../../lib/serviceCatalog';

export async function generateMetadata({ params }) {
  const { tool } = await params;
  const hit = findBy(aiTools, 'slug', tool);
  return {
    title: hit ? `${hit.name} | POPIPLUG AI` : 'AI Tool | POPIPLUG AI',
    description: hit ? hit.description : 'Ferramenta de IA POPIPLUG AI.'
  };
}

export default async function AiToolPage({ params }) {
  const { tool } = await params;
  const hit = findBy(aiTools, 'slug', tool);
  if (!hit) notFound();

  const others = aiTools.filter((item) => item.slug !== hit.slug);

  return (
    <ServicePromptPage
      tag={hit.group}
      title={hit.name}
      description={hit.description}
      prompt={hit.prompt}
      promptLabel={`Prompt — ${hit.name}`}
      crumb={[
        { label: 'Inicio', href: '/' },
        { label: 'AI Tools', href: '/ai-tools' },
        { label: hit.name }
      ]}
      cardsTitle="Outras ferramentas"
      cardsSubtitle="Continue a editar com a suite completa"
      cards={others.map((item) => ({
        key: item.slug,
        title: item.name,
        description: item.description,
        tone: item.tone,
        badge: item.group,
        meta: item.group,
        href: `/ai-tools/${item.slug}`
      }))}
      note={
        'Dica: combine esta ferramenta com as de Video para encadear edicao, ' +
        'traducao e sincronizacao de labios no mesmo projeto.'
      }
    />
  );
}
