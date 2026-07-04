import { ModelDetail } from '../../../components/ModelHub';

export default function Page({ params }) {
  return <ModelDetail slug={params.slug} />;
}
