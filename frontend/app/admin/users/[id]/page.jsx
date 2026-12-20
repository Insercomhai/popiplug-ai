import AdminPanel from '../../../../components/AdminPanel';

export default async function Page({ params }) {
  const { id } = await params;
  return <AdminPanel initialSection="users" userId={id} />;
}

