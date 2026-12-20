import AuthPage from '../../components/AuthPage';

export const metadata = {
  title: 'Verificar e-mail | POPIPLUG AI'
};

export default function Page() {
  return <AuthPage initialMode="verify" />;
}
