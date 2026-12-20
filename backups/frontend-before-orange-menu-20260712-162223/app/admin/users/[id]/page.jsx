import AdminPanel from '../../../../components/AdminPanel';

export default function Page({ params }) {
  return <AdminPanel initialSection="users" userId={params.id} />;
}

