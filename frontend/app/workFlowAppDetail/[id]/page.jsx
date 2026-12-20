import { notFound } from 'next/navigation';
import ServicePromptPage from '../../../components/ServicePromptPage';
import { workflowApps, titleFromId } from '../../../lib/serviceCatalog';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const name = titleFromId(workflowApps, id, 'Workflow');
  return { title: `${name} | POPIPLUG AI`, description: `Workflow de IA: ${name}.` };
}

export default async function WorkFlowAppDetailPage({ params }) {
  const { id } = await params;
  const app = workflowApps.find((item) => item.id === id);
  if (!app) notFound();

  const others = workflowApps.filter((item) => item.id !== app.id);

  return (
    <ServicePromptPage
      tag={app.category}
      title={app.name}
      description={`Workflow de ${app.category.toLowerCase()} que encadeia os passos de criacao automaticamente.`}
      prompt={`${app.name}: execute o fluxo completo com os parametros por omissao e mantenha a coerencia visual entre cada passo.`}
      promptLabel={`Prompt — ${app.name}`}
      crumb={[
        { label: 'Inicio', href: '/' },
        { label: 'Workflows', href: '/agents' },
        { label: app.name }
      ]}
      cardsTitle="Outros workflows"
      cardsSubtitle={`${others.length} fluxos disponiveis`}
      cards={others.map((item) => ({
        key: item.id,
        title: item.name,
        description: `Fluxo de ${item.category.toLowerCase()} pronto a executar.`,
        tone: item.tone,
        badge: item.category,
        meta: item.category,
        href: `/workFlowAppDetail/${item.id}`
      }))}
      note="Workflows correm no motor de jobs: pode acompanhar o progresso em tempo real no dashboard."
    />
  );
}
