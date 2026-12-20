import Link from 'next/link';
import SiteHeader from './SiteHeader';

function titleFromSegments(segments = []) {
  const last = segments.at(-1) || 'pagina';
  return last.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function ComingSoonPage({ segments = [] }) {
  const title = titleFromSegments(segments);

  return (
    <>
      <SiteHeader />
      <main className="comingSoonPage">
        <section className="comingSoonPanel">
          <span>POPIPLUG AI</span>
          <h1>{title}</h1>
          <p>
            Esta tela ja esta reservada no projeto. Assim o link abre corretamente
            enquanto finalizamos o conteudo definitivo da pagina.
          </p>
          <div>
            <Link href="/pt-pt">Voltar ao inicio</Link>
            <Link href="/pt-pt/dashboard">Abrir dashboard</Link>
          </div>
        </section>
      </main>
    </>
  );
}
