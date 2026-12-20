import ProductEditShell from '../../../../../components/ProductEditShell';

export default async function ProductEditPage({ params }) {
  const resolvedParams = await params;
  return <ProductEditShell slug={resolvedParams.slug} />;
}