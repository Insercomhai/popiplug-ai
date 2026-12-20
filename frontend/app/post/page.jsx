import ServicePromptPage from '../../components/ServicePromptPage';
import { posts } from '../../lib/posts';

export const metadata = {
  title: 'Community Posts | POPIPLUG AI',
  description: 'Explore as criacoes mais recentes da comunidade POPIPLUG AI.'
};

const cards = posts.map((post) => ({
  key: post.id,
  title: post.title,
  description: `${post.kind} · ${post.ratio} · ${post.likes.toLocaleString('pt-PT')} gosto(s)`,
  image: post.image,
  tone: post.tone,
  badge: post.kind,
  meta: post.ratio,
  href: `/postDetail/${post.id}`
}));

export default function PostIndexPage() {
  return (
    <ServicePromptPage
      tag="Comunidade"
      title="Criacoes da comunidade"
      description="Veja o que outros criadores estao a gerar e reutilize o prompt de qualquer publicacao."
      prompt="Gere uma imagem no estilo anime com iluminacao dramatica, composicao vertical 9:16 e cores saturadas."
      promptLabel="Prompt em destaque"
      crumb={[{ label: 'Inicio', href: '/' }, { label: 'Posts' }]}
      cardsTitle="Publicacoes recentes"
      cardsSubtitle={`${posts.length} criacoes`}
      cards={cards}
      note="Clique num card para abrir a publicacao e ver o prompt, o modelo e os metricas."
    />
  );
}
