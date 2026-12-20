import Link from 'next/link';

export default function GlobalFooter() {
  return (
    <footer className="globalFooter">
      <div>
        <strong>POPIPLUG AI</strong>
        <p>AI platform for video, image, avatars, marketplace, developers and business workflows.</p>
      </div>
      <nav aria-label="Footer navigation">
        <Link href="/docs">Docs</Link>
        <Link href="/developers">Developers</Link>
        <Link href="/support">Support</Link>
        <Link href="/status">Status</Link>
      </nav>
    </footer>
  );
}
