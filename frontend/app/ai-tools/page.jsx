import ServicePromptPage from '../../components/ServicePromptPage';
import { aiTools } from '../../lib/serviceCatalog';

export const metadata = {
  title: 'AI Tools | POPIPLUG AI',
  description:
    'Ferramentas de IA para remover fundos, apagar objetos, trocar rostos, ampliar imagens e controlar movimento.'
};

const cards = aiTools.map((tool) => ({
  key: tool.slug,
  title: tool.name,
  description: tool.description,
  tone: tool.tone,
  badge: tool.group,
  meta: tool.group,
  href: `/ai-tools/${tool.slug}`
}));

export default function AiToolsIndexPage() {
  return (
    <ServicePromptPage
      tag="AI Tools"
      title="Ferramentas de IA"
      description="Seis ferramentas prontas a usar para editar imagens e video sem instalacao. Escolha uma, cole o prompt e gere."
      prompt="Remova o objeto indesejado da foto e reconstrua o fundo com luz coerente, preservando a textura original."
      crumb={[{ label: 'Inicio', href: '/' }, { label: 'AI Tools' }]}
      cardsTitle="Todas as ferramentas"
      cardsSubtitle={`${aiTools.length} ferramentas disponiveis`}
      cards={cards}
      note={
        'Cada ferramenta abre a sua propria pagina com o prompt optimizado no topo. ' +
        'Tambem pode encontrar estas ferramentas no menu lateral em Servicos.'
      }
    />
  );
}
