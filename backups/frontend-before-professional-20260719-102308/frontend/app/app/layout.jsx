import '../app-shell.css';
import AppShell from '../../components/AppShell';

export const metadata = {
  title: 'App | POPIPLUG AI'
};

export default function AuthenticatedAppLayout({ children }) {
  return <AppShell>{children}</AppShell>;
}