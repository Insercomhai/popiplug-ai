import ServicePromptPage from '../../../components/ServicePromptPage';
import { createPages, createImageModels, aiTools, findBy } from '../../../lib/serviceCatalog';

const page = findBy(createPages, 'slug', 'image');

export const metadata = {
  title: `${page.name} | POPIPLUG AI`,
  description: page.description
};

const cards = [
  ...createImageModels.map((model) => ({
    key: model.id,
    title: model.name,
    description: 'Modelo de geracao de imagem disponivel no studio.',
    tone: model.tone,
    badge: 'Modelo',
    meta: 'Imagem',
    href: `/models/detail/${model.id}`
  })),
  ...aiTools
    .filter((tool) => tool.group === 'Imagem')
    .map((tool) => ({
      key: tool.slug,
      title: tool.name,
      description: tool.description,
      tone: tool.tone,
      badge: 'Ferramenta',
      meta: 'Edicao',
      href: `/ai-tools/${tool.slug}`
    }))
];

export default function CreateImagePage() {
  return (
    <ServicePromptPage
      tag={page.tag}
      title={page.name}
      description={page.description}
      prompt={page.prompt}
      promptLabel="Prompt — gerar imagem"
      crumb={[{ label: 'Inicio', href: '/' }, { label: 'Create', href: '/create/image' }, { label: 'Image' }]}
      cardsTitle="Modelos e ferramentas de imagem"
      cardsSubtitle={`${cards.length} opcoes`}
      cards={cards}
      note="Escolha um modelo acima para ver os detalhes, ou abra uma ferramenta de edicao para refinar o resultado."
    />
  );
}
