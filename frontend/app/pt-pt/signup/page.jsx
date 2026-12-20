import AuthPage from '../../../components/AuthPage';

export const metadata = {
  title: 'Cadastro | POPIPLUG AI',
  description: 'Crie a sua conta POPIPLUG AI e comece a gerar videos, imagens e avatares.'
};

export default function Page() {
  return <AuthPage initialMode="register" />;
}
