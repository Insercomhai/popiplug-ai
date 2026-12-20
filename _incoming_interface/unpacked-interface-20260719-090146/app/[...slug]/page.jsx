import ComingSoonPage from '../../components/ComingSoonPage';

export default function RootFallbackPage({ params }) {
  return <ComingSoonPage segments={params.slug} />;
}
