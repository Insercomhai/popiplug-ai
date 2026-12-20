import WorkflowStudio from '../../../components/WorkflowStudio';

export default async function Page({ params }) {
  const { id } = await params;
  return <WorkflowStudio mode="detail" workflowId={id} />;
}
