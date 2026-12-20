import Link from 'next/link';
import { pageTitleFromPath } from '../lib/navigation';

export default function Breadcrumbs({ pathname }) {
  if (!pathname || pathname === '/') return null;

  const parts = pathname.split('/').filter(Boolean);
  const crumbs = parts.map((part, index) => {
    const href = `/${parts.slice(0, index + 1).join('/')}`;
    return { href, label: pageTitleFromPath(href) || part.replace(/-/g, ' ') };
  });

  return (
    <nav className="globalBreadcrumbs" aria-label="Breadcrumbs">
      <Link href="/">Home</Link>
      {crumbs.map((crumb, index) => (
        <span key={crumb.href}>
          <i>/</i>
          {index === crumbs.length - 1 ? <b>{crumb.label}</b> : <Link href={crumb.href}>{crumb.label}</Link>}
        </span>
      ))}
    </nav>
  );
}
