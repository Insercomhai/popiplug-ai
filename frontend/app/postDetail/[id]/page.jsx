import { notFound } from 'next/navigation';
import ServicePromptPage from '../../../components/ServicePromptPage';
import { posts, getPost } from '../../../lib/posts';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const post = getPost(id);
  return {
    title: post ? `${post.title} | POPIPLUG AI` : 'Post | POPIPLUG AI',
    description: post ? post.title : 'Criacao da comunidade POPIPLUG AI.'
  };
}

export default async function PostDetailPage({ params }) {
  const { id } = await params;
  const post = getPost(id);
  if (!post) notFound();

  const others = posts.filter((item) => item.id !== post.id);

  return (
    <ServicePromptPage
      tag={post.kind}
      title={post.title}
      description={`${post.kind} · ${post.ratio} · ${post.likes.toLocaleString('pt-PT')} gosto(s) · ${post.tasks} tarefas geradas`}
      prompt={`${post.title}. Estilo detalhado, iluminacao coerente, alta definicao, composicao ${post.ratio}.`}
      promptLabel="Prompt desta publicacao"
      crumb={[
        { label: 'Inicio', href: '/' },
        { label: 'Posts', href: '/post' },
        { label: 'Publicacao' }
      ]}
      cardsTitle="Outras criacoes"
      cardsSubtitle={`${others.length} publicacoes da comunidade`}
      cards={others.map((item) => ({
        key: item.id,
        title: item.title,
        description: `${item.kind} · ${item.likes.toLocaleString('pt-PT')} gosto(s)`,
        image: item.image,
        tone: item.tone,
        badge: item.kind,
        meta: item.ratio,
        href: `/postDetail/${item.id}`
      }))}
      note="Copie o prompt acima para gerar algo semelhante com o modelo da sua escolha."
    />
  );
}
