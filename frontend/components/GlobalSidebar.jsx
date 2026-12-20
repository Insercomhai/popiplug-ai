import Link from 'next/link';
import { navSections, serviceSubmenus } from '../lib/navigation';

/* Menu lateral com submenus expansiveis.
   Usa <details>/<summary> nativos: abre e fecha sem JavaScript de cliente,
   mantendo o componente como Server Component. `open` vem calculado no
   servidor para que a rota actual apareca ja expandida. */
export default function GlobalSidebar({ pathname }) {
  const sections = navSections();
  const submenus = serviceSubmenus();

  const isCurrent = (href) =>
    pathname === href || (href !== '/' && Boolean(pathname?.startsWith(`${href}/`)));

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
            const children = submenus[item.href];
            const active = isCurrent(item.href);

            if (!children?.length) {
              return (
                <Link
                  className={active ? 'active' : ''}
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </Link>
              );
            }

            const open =
              active || children.some((child) => isCurrent(child.href));

            return (
              <details className="globalSidebarMenu" open={open} key={item.href}>
                <summary className={active ? 'active' : ''}>
                  <span>{item.label}</span>
                  <i aria-hidden="true">&#9662;</i>
                </summary>

                <div className="globalSidebarSub">
                  <Link className={active ? 'active' : ''} href={item.href}>
                    Overview
                  </Link>
                  {children.map((child) => (
                    <Link
                      className={isCurrent(child.href) ? 'active' : ''}
                      href={child.href}
                      key={child.href}
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              </details>
            );
          })}
        </nav>
      ))}
    </aside>
  );
}
