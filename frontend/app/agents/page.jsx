import ServicePromptPage from '../../components/ServicePromptPage';
import { agentsPage, workflowApps } from '../../lib/serviceCatalog';

export const metadata = {
  title: 'AI Agents | POPIPLUG AI',
  description: agentsPage.description
};

const cards = workflowApps.map((app) => ({
  key: app.id,
  title: app.name,
  description: `Fluxo de agente para ${app.category.toLowerCase()} — executa os passos em cadeia.`,
  tone: app.tone,
  badge: app.category,
  meta: app.category,
  href: `/workFlowAppDetail/${app.id}`
}));

export default function AgentsPage() {
  return (
    <ServicePromptPage
      tag="Agents"
      title={agentsPage.name}
      description={agentsPage.description}
      prompt={agentsPage.prompt}
      promptLabel="Prompt do agente"
      crumb={[{ label: 'Inicio', href: '/' }, { label: 'Agents' }]}
      cardsTitle="Workflows dos agentes"
      cardsSubtitle={`${cards.length} fluxos prontos a executar`}
      cards={cards}
      note={
        'Agentes combinam geracao de imagem, video e legendas num unico fluxo. ' +
        'Cada workflow abre a sua pagina com o prompt no topo.'
      }
    />
  );
}
