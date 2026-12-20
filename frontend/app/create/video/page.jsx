import ServicePromptPage from '../../../components/ServicePromptPage';
import { createPages, createVideoModels, createEffects, findBy } from '../../../lib/serviceCatalog';

const page = findBy(createPages, 'slug', 'video');

export const metadata = {
  title: `${page.name} | POPIPLUG AI`,
  description: page.description
};

const cards = [
  ...createVideoModels.map((model) => ({
    key: model.id,
    title: model.name,
    description: 'Modelo de geracao de video disponivel no studio.',
    tone: model.tone,
    badge: 'Modelo',
    meta: 'Video',
    href: `/models/detail/${model.id}`
  })),
  ...createEffects.map((effect) => ({
    key: effect.id,
    title: effect.name,
    description: effect.description,
    tone: effect.tone,
    badge: 'Efeito',
    meta: 'Efeito',
    href: `/create/effect/${effect.id}`
  }))
];

export default function CreateVideoPage() {
  return (
    <ServicePromptPage
      tag={page.tag}
      title={page.name}
      description={page.description}
      prompt={page.prompt}
      promptLabel="Prompt — gerar video"
      crumb={[{ label: 'Inicio', href: '/' }, { label: 'Create', href: '/create/video' }, { label: 'Video' }]}
      cardsTitle="Modelos e efeitos de video"
      cardsSubtitle={`${cards.length} opcoes`}
      cards={cards}
      note="Cada modelo tem o seu estilo: Seedance para movimento, Kling para realismo, Wan para animacao."
    />
  );
}
