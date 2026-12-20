import AuthPage from '../../components/AuthPage';

export const metadata = {
  title: 'Recuperar senha | POPIPLUG AI'
};

export default function Page() {
  return <AuthPage initialMode="recover" />;
}
