import Link from 'next/link';
import {
  seaArtArchetypes,
  seaArtCardRenderers,
  ArchetypeLocalLink
} from '../../components/SeaArtCards';

export const metadata = {
  title: 'Arquétipos de Card | POPIPLUG AI',
  description:
    'Galeria de referência com os 14 arquétipos de card sem conteúdo, extraídos da auditoria estrutural do SeaArt.ai.'
};

export default function SeaArtCardsPage() {
  return (
    <main className="min-h-screen bg-[#0B0D12] text-slate-200 antialiased">
      <div className="max-w-7xl mx-auto px-6 py-10 space-y-14">
        <header className="border-b border-slate-800 pb-6 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold text-white">
              Arquétipos de Card — Auditoria SeaArt.ai
            </h1>
            <Link
              href="/"
              className="text-xs text-slate-400 hover:text-white border border-slate-800 rounded-lg px-3 py-1.5"
            >
              &larr; Voltar ao início
            </Link>
          </div>
          <p className="text-sm text-slate-400 max-w-3xl">
            {seaArtArchetypes.length} arquétipos estruturais <strong className="text-slate-200">sem conteúdo</strong>{' '}
            — media slot vazio, avatar e linhas de texto. É sobre esta estrutura que a troca de
            conteúdo real acontece, sem mexer no layout.
          </p>
          <p className="text-xs text-slate-500 font-mono">
            reference\seaart-model\seaart-ai-auditoria-completa.json ·{' '}
            reference\seaart-model\seaart-todas-interfaces-sem-conteudo.html ·{' '}
            reference\seaart-model\SeaArtEmptyCards.tsx
          </p>
        </header>

        <nav className="flex flex-wrap gap-2">
          {seaArtArchetypes.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="text-xs border border-slate-800 bg-[#131720] rounded-full px-3 py-1.5 text-slate-400 hover:text-white hover:border-slate-700"
            >
              {item.name}
            </a>
          ))}
        </nav>

        {seaArtArchetypes.map((item, index) => {
          const Renderer = seaArtCardRenderers[item.id];

          return (
            <section key={item.id} id={item.id} className="space-y-5 scroll-mt-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-xs font-mono text-slate-500">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h2 className="text-lg font-semibold text-white">{item.name}</h2>
                  <code className="text-[11px] font-mono text-indigo-400">{item.aspectLabel}</code>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span>usado em: {item.pages.join(' · ')}</span>
                  <ArchetypeLocalLink type={item.id} />
                </div>
              </div>

              <p className="text-xs text-slate-500 border-l-2 border-slate-800 pl-3">
                {item.container}
              </p>

              <div className="rounded-xl border border-dashed border-slate-800 bg-[#0E1118]/60 p-4 overflow-x-auto">
                <div className={item.grid}>
                  <Renderer />
                </div>
              </div>
            </section>
          );
        })}

        <footer className="border-t border-slate-800 pt-6 text-xs text-slate-500 flex flex-wrap gap-4 justify-between">
          <span>
            Fonte: auditoria estrutural de https://www.seaart.ai/ — 11 páginas, 14 arquétipos.
          </span>
          <Link href="/" className="text-slate-400 hover:text-white">
            Início &rarr;
          </Link>
        </footer>
      </div>
    </main>
  );
}
