import UserDashboard from '../../components/UserDashboard';
import AppShell from '../../components/AppShell';

export default function AppDashboardPage() {
  return <AppShell><UserDashboard view="overview" /></AppShell>;
}
