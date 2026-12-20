'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMemo, useState } from 'react';

const primaryNav = [
  { href: '/app', label: 'Home', icon: 'H' },
  { href: '/app/image', label: 'Image AI', icon: 'I' },
  { href: '/app/video', label: 'Video AI', icon: 'V' },
  { href: '/app/avatar', label: 'Avatar AI', icon: 'A' },
  { href: '/app/voice', label: 'Voice AI', icon: 'O' },
  { href: '/app/music', label: 'Music AI', icon: 'M' },
  { href: '/app/prompt', label: 'Prompt Studio', icon: 'P' },
  { href: '/app/models', label: 'AI Models', icon: 'L' },
  { href: '/workflows', label: 'Workflows', icon: 'W' },
  { href: '/creator', label: 'Creator Studio', icon: 'C' },
  { href: '/assets', label: 'Assets', icon: 'D' },
  { href: '/marketplace', label: 'Marketplace', icon: 'K' },
  { href: '/app/community', label: 'Community', icon: 'N' },
  { href: '/enterprise/governance', label: 'Enterprise', icon: 'E' },
  { href: '/billing', label: 'Billing', icon: 'B' },
  { href: '/developers', label: 'Developers', icon: 'X' }
];

const enterpriseNav = [
  { href: '/enterprise/governance', label: 'Governance' },
  { href: '/enterprise/operations', label: 'Operations' },
  { href: '/enterprise/observability', label: 'Observability' },
  { href: '/enterprise/alerts', label: 'Alerts' },
  { href: '/enterprise/reports', label: 'Reports' }
];

const accountNav = [
  { href: '/app/profile', label: 'Profile' },
  { href: '/app/security', label: 'Security' },
  { href: '/app/settings', label: 'Settings' }
];

function isActive(pathname, href) {
  return pathname === href || (href !== '/app' && pathname?.startsWith(`${href}/`));
}

function readUser() {
  if (typeof window === 'undefined') return null;
  try { return JSON.parse(window.localStorage.getItem('popiplug_user') || 'null'); } catch { return null; }
}

export default function AppShell({ children }) {
  const pathname = usePathname() || '/app';
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const user = typeof window === 'undefined' ? null : readUser();

  const activeItem = useMemo(() => primaryNav.find((item) => isActive(pathname, item.href)) || accountNav.find((item) => isActive(pathname, item.href)), [pathname]);
  const shellClass = `appShellV2${collapsed ? ' appShellV2Collapsed' : ''}${drawerOpen ? ' appShellV2DrawerOpen' : ''}`;

  function closeMenus() {
    setCreateOpen(false); setNoticeOpen(false); setUserOpen(false); setDrawerOpen(false);
  }

  function logout() {
    window.localStorage.removeItem('popiplug_token');
    window.localStorage.removeItem('popiplug_user');
    window.location.href = '/login';
  }

  const nav = (
    <>
      <div className="appShellV2BrandRow">
        <Link className="appShellV2Brand" href="/app" onClick={closeMenus} aria-label="PopiPlug AI home">
          <span> P </span>
          <strong>PopiPlug <em>AI</em></strong>
        </Link>
        <button className="appShellV2Collapse" type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? '>' : '<'}</button>
      </div>
      <nav className="appShellV2Nav" aria-label="Application navigation">
        {primaryNav.map((item) => <Link key={item.href} href={item.href} onClick={closeMenus} className={isActive(pathname, item.href) ? 'isActive' : ''}><span>{item.icon}</span><b>{item.label}</b></Link>)}
      </nav>
      <div className="appShellV2Group">
        <p>Enterprise</p>
        {enterpriseNav.map((item) => <Link key={item.href} href={item.href} onClick={closeMenus} className={isActive(pathname, item.href) ? 'isActive' : ''}>{item.label}</Link>)}
      </div>
      <div className="appShellV2Group appShellV2AccountLinks">
        <p>Account</p>
        {accountNav.map((item) => <Link key={item.href} href={item.href} onClick={closeMenus} className={isActive(pathname, item.href) ? 'isActive' : ''}>{item.label}</Link>)}
      </div>
    </>
  );

  return (
    <div className={shellClass}>
      <aside className="appShellV2Sidebar" aria-label="PopiPlug AI application sidebar">{nav}</aside>
      <button className="appShellV2Scrim" type="button" aria-label="Close navigation" onClick={() => setDrawerOpen(false)} />
      <div className="appShellV2Main">
        <header className="appShellV2Topbar">
          <button className="appShellV2Menu" type="button" onClick={() => setDrawerOpen(true)} aria-label="Open navigation">☰</button>
          <div className="appShellV2RouteMeta"><span>Workspace</span><strong>{activeItem?.label || 'PopiPlug AI'}</strong></div>
          <label className="appShellV2Search"><span>Search</span><input type="search" placeholder="Search prompts, assets, models, workflows" /></label>
          <div className="appShellV2Actions">
            <Link className="appShellV2Credits" href="/dashboard/credits" aria-label="Credits balance">100 credits</Link>
            <div className="appShellV2MenuAnchor">
              <button className="appShellV2Create" type="button" onClick={() => setCreateOpen((value) => !value)}>Create</button>
              {createOpen ? <div className="appShellV2Dropdown"><Link href="/app/image" onClick={closeMenus}>Image generation</Link><Link href="/app/video" onClick={closeMenus}>Video generation</Link><Link href="/workflows/new" onClick={closeMenus}>New workflow</Link><Link href="/prompts/library" onClick={closeMenus}>Prompt library</Link></div> : null}
            </div>
            <div className="appShellV2MenuAnchor">
              <button className="appShellV2IconButton" type="button" onClick={() => setNoticeOpen((value) => !value)} aria-label="Open notifications">N</button>
              {noticeOpen ? <div className="appShellV2Dropdown appShellV2Notice"><strong>Notifications</strong><p>Operations, workflow and generation updates appear here.</p><Link href="/notifications" onClick={closeMenus}>View all</Link></div> : null}
            </div>
            <div className="appShellV2MenuAnchor">
              <button className="appShellV2User" type="button" onClick={() => setUserOpen((value) => !value)} aria-label="Open user menu">{(user?.name || user?.email || 'P').slice(0, 1).toUpperCase()}</button>
              {userOpen ? <div className="appShellV2Dropdown appShellV2UserMenu"><strong>{user?.name || 'PopiPlug Creator'}</strong><span>{user?.email || 'preview workspace'}</span><Link href="/app/profile" onClick={closeMenus}>Profile</Link><Link href="/app/security" onClick={closeMenus}>Security</Link><Link href="/app/settings" onClick={closeMenus}>Settings</Link><button type="button" onClick={logout}>Sign out</button></div> : null}
            </div>
          </div>
        </header>
        <main className="appShellV2Content">{children}</main>
      </div>
    </div>
  );
}
