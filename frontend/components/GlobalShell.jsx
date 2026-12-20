'use client';

import { usePathname } from 'next/navigation';
import Breadcrumbs from './Breadcrumbs';
import GlobalFooter from './GlobalFooter';
import GlobalSidebar from './GlobalSidebar';
import SiteHeader from './SiteHeader';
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
    <div className="globalShell">
      {/* Interface real: barra de promocao + logo P/cabo + mega menu de servicos.
          Renderizado fora do Provider para NAO ser suprimido; o Provider abaixo
          mantem suppressLocalHeader=true para a instancia local de cada pagina
          (ex.: home) retornar null e nao duplicar o header. */}
      <SiteHeader />

      <GlobalChromeContext.Provider value={{ suppressLocalHeader: true }}>
        <div className="globalShellBody">
          <GlobalSidebar pathname={pathname} />
          <div className="globalShellMain">
            <Breadcrumbs pathname={pathname} />
            {children}
            <GlobalFooter />
          </div>
        </div>
      </GlobalChromeContext.Provider>
    </div>
  );
}
