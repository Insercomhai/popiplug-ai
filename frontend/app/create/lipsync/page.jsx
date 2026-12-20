import ServicePromptPage from '../../../components/ServicePromptPage';
import { createPages, createVideoModels, aiTools, findBy } from '../../../lib/serviceCatalog';

const page = findBy(createPages, 'slug', 'lipsync');

export const metadata = {
  title: `${page.name} | POPIPLUG AI`,
  description: page.description
};

const cards = [
  ...createVideoModels.slice(0, 3).map((model) => ({
    key: model.id,
    title: model.name,
    description: 'Modelo de video usado na extracao e reconstrucao de labios.',
    tone: model.tone,
    badge: 'Modelo',
    meta: 'Video',
    href: `/models/detail/${model.id}`
  })),
  ...aiTools
    .filter((tool) => tool.group === 'Video')
    .map((tool) => ({
      key: tool.slug,
      title: tool.name,
      description: tool.description,
      tone: tool.tone,
      badge: 'Ferramenta',
      meta: 'Video',
      href: `/ai-tools/${tool.slug}`
    }))
];

export default function CreateLipSyncPage() {
  return (
    <ServicePromptPage
      tag={page.tag}
      title={page.name}
      description={page.description}
      prompt={page.prompt}
      promptLabel="Prompt — sincronizar labios"
      crumb={[{ label: 'Inicio', href: '/' }, { label: 'Create', href: '/create/lipsync' }, { label: 'Lip Sync' }]}
      cardsTitle="Modelos e ferramentas relacionadas"
      cardsSubtitle={`${cards.length} opcoes`}
      cards={cards}
      note="Facas upload do video e do audio novo; o motor preserva a expressao facial original enquanto ajusta os labios."
    />
  );
}
