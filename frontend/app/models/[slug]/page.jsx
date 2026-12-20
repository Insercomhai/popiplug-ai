import { ModelDetail } from '../../../components/ModelHub';

export default async function Page({ params }) {
  const { slug } = await params;
  return <ModelDetail slug={slug} />;
}
