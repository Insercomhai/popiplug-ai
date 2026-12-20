import Link from 'next/link';
import { appConfig } from '../lib/config';

const links = [
  ['/', 'Studio'],
  ['/dashboard', 'Dashboard'],
  ['/tools/avatar-video', 'Avatar Video'],
  ['/tools/face-swap', 'Face Swap'],
  ['/tools/translate-video', 'Traduzir Video'],
  ['/tools/image-to-video', 'Imagem para Video']
];

export default function Sidebar() {
  return (
    <aside className="sidebar" aria-label="Menu principal">
      <Link className="brand" href="/" aria-label="POPIPLUG AI inicio">
        <span className="brandIcon">P</span>
        <span><strong>{appConfig.name}</strong><small>Video intelligence</small></span>
      </Link>
      <nav className="nav">
        {links.map(([href, label]) => <Link className="navItem" key={href} href={href}>{label}</Link>)}
      </nav>
      <div className="usage">
        <div><strong>74%</strong><span>creditos disponiveis</span></div>
        <div className="usageBar"><i /></div>
      </div>
    </aside>
  );
}
