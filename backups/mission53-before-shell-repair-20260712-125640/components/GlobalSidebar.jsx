import Link from 'next/link';
import { navSections } from '../lib/navigation';

export default function GlobalSidebar({ pathname }) {
  const sections = navSections();

  return (
    <aside className="globalSidebar" aria-label="Platform navigation">
      <div className="globalSidebarBrand">
        <span>P</span>
        <div>
          <strong>POPIPLUG AI</strong>
          <small>Global Platform</small>
        </div>
      </div>

      {Object.entries(sections).map(([section, items]) => (
        <nav className="globalSidebarGroup" key={section} aria-label={section}>
          <p>{section}</p>
          {items.map((item) => {
            const active = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href));
            return <Link className={active ? 'active' : ''} href={item.href} key={item.href}>{item.label}</Link>;
          })}
        </nav>
      ))}
    </aside>
  );
}
