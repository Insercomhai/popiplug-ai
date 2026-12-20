import ServicePromptPage from '../../../components/ServicePromptPage';
import { createPages, createVideoModels, workflowApps, findBy } from '../../../lib/serviceCatalog';

const page = findBy(createPages, 'slug', 'element');

export const metadata = {
  title: `${page.name} | POPIPLUG AI`,
  description: page.description
};

const cards = [
  ...workflowApps
    .filter((app) => app.category === 'Video' || app.category === 'Efeito')
    .map((app) => ({
      key: app.id,
      title: app.name,
      description: `Workflow de referencia visual — ${app.category.toLowerCase()}.`,
      tone: app.tone,
      badge: app.category,
      meta: 'Workflow',
      href: `/workFlowAppDetail/${app.id}`
    })),
  ...createVideoModels.slice(0, 4).map((model) => ({
    key: model.id,
    title: model.name,
    description: 'Modelo de video compativel com elementos de referencia.',
    tone: model.tone,
    badge: 'Modelo',
    meta: 'Video',
    href: `/models/detail/${model.id}`
  }))
];

export default function CreateElementPage() {
  return (
    <ServicePromptPage
      tag={page.tag}
      title={page.name}
      description={page.description}
      prompt={page.prompt}
      promptLabel="Prompt — referencia para video"
      crumb={[{ label: 'Inicio', href: '/' }, { label: 'Create', href: '/create/element' }, { label: 'Element' }]}
      cardsTitle="Workflows e modelos"
      cardsSubtitle={`${cards.length} opcoes`}
      cards={cards}
      note="Carregue uma imagem de referencia no studio e use o prompt acima para manter a composicao original."
    />
  );
}
