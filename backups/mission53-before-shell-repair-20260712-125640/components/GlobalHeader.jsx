'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { platformNav } from '../lib/navigation';

const desktopLinks = platformNav.filter((item) => ['/', '/app', '/models', '/marketplace', '/developers', '/plans'].includes(item.href));

export default function GlobalHeader({ pathname }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    const stored = window.localStorage.getItem('popiplug-theme') || 'dark';
    setTheme(stored);
    document.documentElement.dataset.theme = stored;
  }, []);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem('popiplug-theme', next);
  }

  return (
    <header className="globalHeader">
      <Link className="globalHeaderBrand" href="/">
        <span>P</span>
        <strong>POPIPLUG AI</strong>
      </Link>

      <nav className="globalDesktopNav" aria-label="Desktop navigation">
        {desktopLinks.map((item) => {
          const active = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href));
          return <Link className={active ? 'active' : ''} href={item.href} key={item.href}>{item.label}</Link>;
        })}
      </nav>

      <div className="globalHeaderActions">
        <Link className="globalIconButton" href="/notifications" aria-label="Notifications">Alerts</Link>
        <button className="globalIconButton" type="button" onClick={toggleTheme} aria-label="Toggle theme">{theme === 'dark' ? 'Light' : 'Dark'}</button>
        <Link className="globalGhostButton" href="/login">Login</Link>
        <Link className="globalPrimaryButton" href="/app">Open Studio</Link>
        <button className="globalMenuButton" type="button" onClick={() => setMobileOpen((value) => !value)} aria-expanded={mobileOpen} aria-controls="globalMobileMenu">Menu</button>
      </div>

      {mobileOpen ? (
        <nav className="globalMobileMenu" id="globalMobileMenu" aria-label="Mobile navigation">
          {platformNav.map((item) => <Link href={item.href} key={item.href} onClick={() => setMobileOpen(false)}>{item.label}</Link>)}
        </nav>
      ) : null}
    </header>
  );
}


