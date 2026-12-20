'use client';

import { usePathname } from 'next/navigation';
import Breadcrumbs from './Breadcrumbs';
import GlobalFooter from './GlobalFooter';
import GlobalHeader from './GlobalHeader';
import GlobalSidebar from './GlobalSidebar';
import { GlobalChromeContext } from './GlobalChromeContext';

const barePrefixes = ['/api'];
const appPrefixes = ['/app'];
const immersivePrefixes = ['/pt-pt/live-camera', '/pt-pt/holographic-avatar'];
const productEditorPattern = /^\/pt-pt\/apps\/[^/]+\/edit(?:\/.*)?$/;
const localMarketingPrefixes = ['/pt-pt'];
const bareRoutes = ['/login'];
const sidebarPrefixes = ['/admin', '/dashboard'];

function isBareRoute(pathname) {
  return bareRoutes.includes(pathname) || barePrefixes.some((prefix) => pathname?.startsWith(prefix));
}

function isAppRoute(pathname) {
  return appPrefixes.some((prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`));
}

function isImmersiveRoute(pathname) {
  return immersivePrefixes.some((prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`)) || productEditorPattern.test(pathname || '');
}

function usesLocalMarketingChrome(pathname) {
  return pathname === '/' || localMarketingPrefixes.some((prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`));
}

function shouldShowSidebar(pathname) {
  return sidebarPrefixes.some((prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`));
}

export default function GlobalShell({ children }) {
  const pathname = usePathname() || '/';

  if (isBareRoute(pathname) || isAppRoute(pathname) || isImmersiveRoute(pathname) || usesLocalMarketingChrome(pathname)) {
    return children;
  }

  const showSidebar = shouldShowSidebar(pathname);

  return (
    <GlobalChromeContext.Provider value={{ suppressLocalHeader: true }}>
      <div className={showSidebar ? 'globalShell globalShellWithSidebar' : 'globalShell globalShellHeaderOnly'}>
        <GlobalHeader pathname={pathname} />
        <div className="globalShellBody">
          {showSidebar ? <GlobalSidebar pathname={pathname} /> : null}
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
