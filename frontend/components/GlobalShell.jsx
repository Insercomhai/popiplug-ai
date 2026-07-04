'use client';

import { usePathname } from 'next/navigation';
import Breadcrumbs from './Breadcrumbs';
import GlobalFooter from './GlobalFooter';
import GlobalHeader from './GlobalHeader';
import GlobalSidebar from './GlobalSidebar';
import { GlobalChromeContext } from './GlobalChromeContext';

const barePrefixes = ['/api'];
const appPrefixes = ['/app'];
const bareRoutes = ['/login'];

function isBareRoute(pathname) {
  return bareRoutes.includes(pathname) || barePrefixes.some((prefix) => pathname?.startsWith(prefix));
}

function isAppRoute(pathname) {
  return appPrefixes.some((prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`));
}

export default function GlobalShell({ children }) {
  const pathname = usePathname() || '/';

  if (isBareRoute(pathname) || isAppRoute(pathname)) {
    return children;
  }

  return (
    <GlobalChromeContext.Provider value={{ suppressLocalHeader: true }}>
      <div className="globalShell">
        <GlobalHeader pathname={pathname} />
        <div className="globalShellBody">
          <GlobalSidebar pathname={pathname} />
          <div className="globalShellMain">
            <Breadcrumbs pathname={pathname} />
            {children}
            <GlobalFooter />
          </div>
        </div>
      </div>
    </GlobalChromeContext.Provider>
  );
}
