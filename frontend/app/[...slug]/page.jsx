import ComingSoonPage from '../../components/ComingSoonPage';

/* Next 15: `params` e uma Promise — sem `await` o React emite
   "params should be awaited" e segments chega como Promise. */
export default async function RootFallbackPage({ params }) {
  const { slug } = await params;
  return <ComingSoonPage segments={slug} />;
}
