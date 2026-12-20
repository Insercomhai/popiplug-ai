import { MarketplaceDetail } from '../../../components/MarketplaceWorkspace';

export default async function Page({ params }) {
  const { id } = await params;
  return <MarketplaceDetail id={id} />;
}