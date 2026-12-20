import { notFound } from 'next/navigation';
import ServicePromptPage from '../../../../components/ServicePromptPage';
import { modelDetails, createImageModels, createVideoModels } from '../../../../lib/serviceCatalog';

function resolve(id) {
  return (
    modelDetails.find((item) => item.id === id) ||
    createImageModels.find((item) => item.id === id) ||
    createVideoModels.find((item) => item.id === id) ||
    null
  );
}

/* Alguns ids do catalogo nao tem nome no SSR (cartoes de galeria apenas com
   imagem). Em vez de inventar conteudo, usa-se um identificador honesto. */
function displayName(id) {
  const hit = resolve(id);
  return hit ? hit.name : `Modelo ${id.slice(0, 6)}`;
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const name = displayName(id);
  return { title: `${name} | POPIPLUG AI`, description: `Modelo de IA ${name} na plataforma POPIPLUG AI.` };
}

export default async function ModelDetailByIdPage({ params }) {
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();

  const hit = resolve(id);
  const name = displayName(id);
  const kind = hit?.kind || 'Imagem';

  const others = modelDetails.filter((item) => item.id !== id).slice(0, 12);

  const prompt =
    kind === 'Video'
      ? `${name}: gere 5 segundos de video com movimento natural, iluminacao cinematografica e transicao suave.`
      : `${name}: gere uma imagem em alta definicao com iluminacao de estudio, textura realista e composicao equilibrada.`;

  return (
    <ServicePromptPage
      tag={kind}
      title={name}
      description={
        hit
          ? `Modelo de ${kind.toLowerCase()} disponivel no studio POPIPLUG AI, com os parametros optimizados por omissao.`
          : 'Modelo da comunidade disponivel no studio POPIPLUG AI.'
      }
      prompt={prompt}
      promptLabel={`Prompt — ${name}`}
      crumb={[
        { label: 'Inicio', href: '/' },
        { label: 'Models', href: '/models' },
        { label: name }
      ]}
      cardsTitle="Outros modelos"
      cardsSubtitle={`${others.length} modelos para explorar`}
      cards={others.map((item) => ({
        key: item.id,
        title: item.name,
        description: `Modelo de ${item.kind.toLowerCase()}.`,
        tone: item.id.length % 2 ? 'violet' : 'cyan',
        badge: item.kind,
        meta: item.kind,
        href: `/models/detail/${item.id}`
      }))}
      note="O prompt acima ja esta optimizado para este modelo — copie e cole direto no studio."
    />
  );
}
