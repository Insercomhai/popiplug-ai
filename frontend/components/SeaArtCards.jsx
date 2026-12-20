/**
 * SeaArtCards — os 14 arquetipos de card da auditoria do SeaArt.ai,
 * traduzidos de Tailwind-CRX (reference\seaart-model\*.html) para
 * componentes React prontos a usar neste projeto.
 *
 * Fonte da verdade:
 *   reference\seaart-model\seaart-ai-auditoria-completa.json  (slots, proporcoes, regra de conteiner)
 *   reference\seaart-model\seaart-todas-interfaces-sem-conteudo.html (marcacao visual)
 *   reference\seaart-model\SeaArtEmptyCards.tsx (componente base)
 *
 * Todos sao "sem conteudo" de proposito: mostram a STRUCTURA (viewport
 * vazio, avatar, linhas de texto) para que a troca de conteudo real
 * seja uma troca de props, sem mexer no layout.
 */

import Link from 'next/link';

/* ------------------------------------------------------------------
   Registro dos 14 arquetipos (espelha "cardArchetypes" do JSON)
   ------------------------------------------------------------------ */
export const seaArtArchetypes = [
  {
    id: 'hero-banner-card',
    name: 'Hero Banner Card',
    aspectLabel: '21:6 / 16:5',
    grid: 'md:grid-cols-2',
    pages: ['Início & Explorar'],
    container: 'Borda hairline 1px, raio 12px, altura fixa responsiva (200px–260px).'
  },
  {
    id: 'quick-launcher-card',
    name: 'Quick Launcher Card',
    aspectLabel: '16:9 / Horizontal',
    grid: 'md:grid-cols-6',
    pages: ['Início & Explorar', 'AI Apps'],
    container: 'Grade horizontal rolável, largura mínima 180px.'
  },
  {
    id: 'masonry-creation-card',
    name: 'Masonry Creation Card',
    aspectLabel: 'Variável (3:4, 1:1, 9:16, 4:5)',
    grid: 'md:grid-cols-5',
    pages: ['Início & Explorar', 'Perfil & Ativos'],
    container: 'Colunas CSS / Masonry sem conteúdo preenchido, hover revela slot de ação Remix.'
  },
  {
    id: 'model-checkpoint-card',
    name: 'Model Checkpoint / LoRA Card',
    aspectLabel: '3:4',
    grid: 'md:grid-cols-5',
    pages: ['Modelos', 'Perfil & Ativos'],
    container: 'Grid uniforme de 4–5 colunas com proporção estrita 3:4.'
  },
  {
    id: 'studio-parameter-card',
    name: 'Studio Parameter Card',
    aspectLabel: 'Bloco fluido vertical',
    grid: 'md:grid-cols-3',
    pages: ['Criar (Estúdio)'],
    container: 'Empilhado na coluna esquerda de 340px com divisores sutis.'
  },
  {
    id: 'generation-output-card',
    name: 'Generation Output Card',
    aspectLabel: '1:1 / Dinâmico',
    grid: 'md:grid-cols-3',
    pages: ['Criar (Estúdio)'],
    container: 'Grid 1×1 ou 2×2 centralizado no viewport.'
  },
  {
    id: 'canvas-layer-card',
    name: 'Canvas Layer Row Card',
    aspectLabel: 'Linha 48px',
    grid: 'md:grid-cols-2',
    pages: ['Canvas Infinito'],
    container: 'Lista vertical empilhada no inspetor direito.'
  },
  {
    id: 'flow-node-card',
    name: 'Flow Node Card (ComfyUI)',
    aspectLabel: 'Modular 240px–280px',
    grid: 'md:grid-cols-3',
    pages: ['Workflows & Flow'],
    container: 'Posicionamento absoluto sobre grade pontilhada conectado por curvas Bézier SVG.'
  },
  {
    id: 'workflow-template-card',
    name: 'Workflow Template Card',
    aspectLabel: '16:9',
    grid: 'md:grid-cols-3',
    pages: ['Workflows & Flow'],
    container: 'Grid de 3 colunas em desktop.'
  },
  {
    id: 'before-after-app-card',
    name: 'Before/After AI App Card',
    aspectLabel: '4:3 (Dividido 50/50)',
    grid: 'md:grid-cols-3',
    pages: ['AI Apps & Swift AI'],
    container: 'Divisão visual vertical limpa com indicador central.'
  },
  {
    id: 'character-portrait-card',
    name: 'Character Portrait Card',
    aspectLabel: '3:4',
    grid: 'md:grid-cols-5',
    pages: ['Personagens & Cyberpub'],
    container: 'Grid 4–5 colunas com área de texto reservada no terço inferior.'
  },
  {
    id: 'training-dataset-card',
    name: 'Training Dataset Dropzone Card',
    aspectLabel: '1:1',
    grid: 'md:grid-cols-5',
    pages: ['Treinar Modelo'],
    container: 'Grid quadrado uniforme 5–6 colunas.'
  },
  {
    id: 'collection-folder-card',
    name: 'Collection Folder Card',
    aspectLabel: '4:3 (Grade 2×2 interna)',
    grid: 'md:grid-cols-4',
    pages: ['Perfil & Ativos'],
    container: 'Agrupamento visual em mosaico 2×2 sem conteúdo.'
  },
  {
    id: 'pricing-tier-card',
    name: 'Pricing Tier Card',
    aspectLabel: 'Vertical 1:1.6',
    grid: 'md:grid-cols-4',
    pages: ['Planos & Créditos'],
    container: 'Grid 4 colunas simétrico com alinhamento inferior do CTA.'
  }
];

/* Partilhadas por todos os cards */
const SHELL = 'rounded-xl border border-slate-800 bg-[#131720] overflow-hidden flex flex-col';
const MEDIA = 'w-full bg-[#0E1118] border-b border-slate-800/80 flex items-center justify-center';
const SLOT_LABEL = 'text-[11px] font-mono text-slate-500 text-center px-2';
const FOOT = 'p-3 flex flex-col gap-2';
const AVATAR = 'w-5 h-5 rounded-full bg-slate-800 shrink-0';
const LINE_A = 'h-2.5 rounded bg-slate-800/80 w-3/4';
const LINE_B = 'h-2.5 rounded bg-slate-800/80 w-1/2';

/** Avatar + uma linha de titulo — rodape tipico */
function CardFoot({ name = true, second = true }) {
  return (
    <div className={FOOT}>
      {name && (
        <div className="flex items-center gap-2">
          <div className={AVATAR} />
          <div className="h-2.5 w-24 rounded bg-slate-800" />
        </div>
      )}
      <div className={LINE_A} />
      {second && <div className={LINE_B} />}
    </div>
  );
}

/* ------------------------------------------------------------------
   1. Base — port do SeaArtEmptyCards.tsx
   ------------------------------------------------------------------ */
export function SeaArtEmptyCard({ aspectClass = 'aspect-[3/4]', showAvatar = true, lines = 2, label }) {
  return (
    <article className={SHELL}>
      <div className={`${MEDIA} ${aspectClass}`}>
        {label && <span className={SLOT_LABEL}>{label}</span>}
      </div>
      <div className={FOOT}>
        {showAvatar && (
          <div className="flex items-center gap-2">
            <div className={AVATAR} />
            <div className="h-2.5 w-24 rounded bg-slate-800" />
          </div>
        )}
        {Array.from({ length: lines }).map((_, idx) => (
          <div key={idx} className={`${idx === 0 ? LINE_A : LINE_B} ${idx > 1 ? 'w-1/3' : ''}`} />
        ))}
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------
   2. Hero Banner — 21:6
   ------------------------------------------------------------------ */
export function HeroBannerCard() {
  return (
    <article className={`${SHELL} w-full`}>
      <div className={`${MEDIA} aspect-[21/6] min-h-[200px]`}>
        <span className={SLOT_LABEL}>Hero Banner Card (21:6 · Sem Conteúdo)</span>
      </div>
      <div className="p-5 flex flex-col gap-3">
        <div className="h-4 w-2/5 rounded bg-slate-700" />
        <div className="h-4 w-1/4 rounded bg-slate-700" />
        <div className="h-2.5 w-1/3 rounded bg-slate-800/80" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-8 w-28 rounded-lg bg-slate-800" />
          <div className="flex gap-1.5">
            <span className="h-1.5 w-5 rounded-full bg-slate-700" />
            <span className="h-1.5 w-1.5 rounded-full bg-slate-800" />
            <span className="h-1.5 w-1.5 rounded-full bg-slate-800" />
          </div>
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------
   3. Quick Launcher — 16:9 horizontal, largura mínima 180px
   ------------------------------------------------------------------ */
export function QuickLauncherCard({ count = 6 }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
      {Array.from({ length: count }).map((_, idx) => (
        <article key={idx} className="h-16 rounded-lg border border-slate-800 bg-[#131720] p-3 flex items-center gap-2.5 min-w-[180px]">
          <div className="w-8 h-8 rounded-md bg-slate-800 shrink-0" />
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="h-2.5 w-4/5 rounded bg-slate-800" />
            <div className="h-2 w-1/2 rounded bg-slate-800/70" />
          </div>
        </article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------
   4. Masonry Creation — proporção variável
   ------------------------------------------------------------------ */
const MASONRY_RATIOS = ['aspect-[3/4]', 'aspect-square', 'aspect-[9/16]', 'aspect-[4/5]', 'aspect-[3/4]'];

export function MasonryCreationCard({ count = 10 }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <SeaArtEmptyCard
          key={idx}
          aspectClass={MASONRY_RATIOS[idx % MASONRY_RATIOS.length]}
          label="Masonry Card"
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------
   5. Model Checkpoint / LoRA — 3:4 com slots topo-esq e topo-dir
   ------------------------------------------------------------------ */
export function ModelCheckpointCard({ count = 10 }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <article key={idx} className={SHELL}>
          <div className={`${MEDIA} aspect-[3/4] relative`}>
            <span className={SLOT_LABEL}>Model Card (3:4)</span>
            <span className="absolute left-2 top-2 h-5 px-2 rounded bg-slate-800/90 text-[9px] font-mono text-slate-400 flex items-center">Tipo/Base</span>
            <span className="absolute right-2 top-2 w-5 h-5 rounded bg-slate-800/90" />
          </div>
          <CardFoot />
        </article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------
   6. Studio Parameter — bloco fluido, valor tabular à direita
   ------------------------------------------------------------------ */
export function StudioParameterCard({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {Array.from({ length: count }).map((_, idx) => (
        <article key={idx} className="rounded-lg border border-slate-800 bg-[#131720] p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="h-2.5 w-24 rounded bg-slate-800" />
            <div className="h-2.5 w-8 rounded bg-slate-700" />
          </div>
          <div className="h-16 rounded-md bg-[#0E1118] border border-slate-800/70" />
          <div className="h-2 w-1/3 rounded bg-slate-800/70" />
        </article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------
   7. Generation Output — moldura vazia + barra de ações
   ------------------------------------------------------------------ */
const OUTPUT_ACTIONS = ['Upscale', 'Variar', 'Inpaint', 'Vídeo', 'Baixar'];

export function GenerationOutputCard({ count = 2 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <article key={idx} className={SHELL}>
          <div className={`${MEDIA} aspect-square`}>
            <span className={SLOT_LABEL}>Generation Output (1:1)</span>
          </div>
          <div className="p-2 flex flex-wrap gap-1.5">
            {OUTPUT_ACTIONS.map((action) => (
              <span key={action} className="h-6 px-2 rounded-md bg-slate-800/70 text-[10px] text-slate-500 flex items-center">
                {action}
              </span>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------
   8. Canvas Layer Row — linha de 48px
   ------------------------------------------------------------------ */
export function CanvasLayerCard({ count = 5 }) {
  return (
    <div className="flex flex-col gap-1.5">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="h-12 rounded-lg border border-slate-800 bg-[#131720] px-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-slate-800 shrink-0" />
          <div className="h-2.5 flex-1 max-w-[160px] rounded bg-slate-800" />
          <div className="ml-auto flex items-center gap-2">
            <span className="w-4 h-4 rounded-sm bg-slate-800" />
            <span className="w-4 h-4 rounded-sm bg-slate-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------
   9. Flow Node (ComfyUI) — 240–280px, portas nas laterais
   ------------------------------------------------------------------ */
export function FlowNodeCard({ ports = 3 }) {
  return (
    <article className="relative w-[260px] rounded-lg border border-slate-800 bg-[#131720] overflow-visible">
      <div className="h-8 rounded-t-lg bg-slate-800/70 px-3 flex items-center">
        <div className="h-2.5 w-20 rounded bg-slate-700" />
      </div>
      <div className="p-3 flex flex-col gap-2">
        {Array.from({ length: ports }).map((_, idx) => (
          <div key={idx} className="h-7 rounded bg-[#0E1118] border border-slate-800" />
        ))}
      </div>
      {Array.from({ length: ports }).map((_, idx) => (
        <span
          key={`out-${idx}`}
          className="absolute -left-1.5 w-3 h-3 rounded-full bg-slate-600 border border-slate-500"
          style={{ top: `${44 + idx * 36}px` }}
        />
      ))}
      {Array.from({ length: ports }).map((_, idx) => (
        <span
          key={`in-${idx}`}
          className="absolute -right-1.5 w-3 h-3 rounded-full bg-slate-600 border border-slate-500"
          style={{ top: `${44 + idx * 36}px` }}
        />
      ))}
    </article>
  );
}

/* ------------------------------------------------------------------
   10. Workflow Template — 16:9
   ------------------------------------------------------------------ */
export function WorkflowTemplateCard({ count = 3 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <article key={idx} className={SHELL}>
          <div className={`${MEDIA} aspect-video`}>
            <span className={SLOT_LABEL}>Workflow Preview (16:9)</span>
          </div>
          <div className={FOOT}>
            <div className="h-3 w-3/5 rounded bg-slate-800" />
            <div className="flex items-center justify-between pt-1">
              <div className="h-2.5 w-16 rounded bg-slate-800/70" />
              <span className="h-6 px-2 rounded-md bg-slate-800 text-[10px] text-slate-500 flex items-center">Executar</span>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------
   11. Before/After AI App — 4:3 dividido 50/50
   ------------------------------------------------------------------ */
export function BeforeAfterAppCard({ count = 3 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <article key={idx} className={SHELL}>
          <div className="relative w-full aspect-[4/3] flex bg-[#0E1118] border-b border-slate-800/80">
            <div className="w-1/2 h-full flex items-center justify-center">
              <span className={SLOT_LABEL}>Antes</span>
            </div>
            <span className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-700" />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-800 border border-slate-700" />
            <div className="w-1/2 h-full flex items-center justify-center">
              <span className={SLOT_LABEL}>Depois</span>
            </div>
          </div>
          <div className={FOOT}>
            <div className="h-3 w-3/5 rounded bg-slate-800" />
            <div className="flex items-center justify-between pt-1">
              <div className="h-2.5 w-14 rounded bg-slate-800/70" />
              <span className="h-6 px-3 rounded-md bg-slate-700 text-[10px] text-slate-300 flex items-center">Usar</span>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------
   12. Character Portrait — 3:4, texto no terço inferior
   ------------------------------------------------------------------ */
export function CharacterPortraitCard({ count = 5 }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <article key={idx} className={SHELL}>
          <div className={`${MEDIA} aspect-[3/4]`}>
            <span className={SLOT_LABEL}>Retrato 3:4</span>
          </div>
          <div className={FOOT}>
            <div className="h-3 w-2/3 rounded bg-slate-800" />
            <div className={LINE_A} />
            <div className={LINE_B} />
            <div className="flex items-center justify-between pt-1">
              <div className="h-2.5 w-12 rounded bg-slate-800/70" />
              <span className="h-6 px-2 rounded-md bg-slate-800 text-[10px] text-slate-500 flex items-center">Conversar</span>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------
   13. Training Dataset Dropzone — 1:1
   ------------------------------------------------------------------ */
export function TrainingDatasetCard({ count = 5 }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <article key={idx} className={SHELL}>
          <div className={`${MEDIA} aspect-square relative`}>
            <span className={SLOT_LABEL}>Dataset 1:1</span>
            <span className="absolute right-2 top-2 h-5 px-2 rounded bg-slate-800/90 text-[9px] font-mono text-slate-400 flex items-center">1024px</span>
          </div>
          <div className="p-3">
            <div className="h-6 rounded-md border border-dashed border-slate-700 bg-[#0E1118]" />
          </div>
        </article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------
   14. Collection Folder — 4:3 com mosaico 2×2
   ------------------------------------------------------------------ */
export function CollectionFolderCard({ count = 4 }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <article key={idx} className={SHELL}>
          <div className="w-full aspect-[4/3] grid grid-cols-2 grid-rows-2 gap-px bg-slate-800 border-b border-slate-800/80">
            {Array.from({ length: 4 }).map((_, q) => (
              <div key={q} className="bg-[#0E1118]" />
            ))}
          </div>
          <div className="p-3 flex items-center justify-between gap-2">
            <div className="h-2.5 flex-1 rounded bg-slate-800" />
            <div className="h-2.5 w-6 rounded bg-slate-800/70" />
          </div>
        </article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------
   15. Pricing Tier — 1:1.6, 5 benefícios, CTA alinhado ao rodapé
   ------------------------------------------------------------------ */
export function PricingTierCard({ count = 4 }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-stretch">
      {Array.from({ length: count }).map((_, idx) => (
        <article key={idx} className={`${SHELL} p-4 gap-3`}>
          <div className="h-3 w-1/2 rounded bg-slate-800" />
          <div className="h-8 w-24 rounded bg-slate-700" />
          <div className="h-2.5 w-2/3 rounded bg-slate-800/70" />
          <div className="flex flex-col gap-2 pt-2 border-t border-slate-800">
            {Array.from({ length: 5 }).map((_, line) => (
              <div key={line} className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-slate-800 shrink-0" />
                <span className={`h-2.5 rounded bg-slate-800/80 ${line % 2 === 0 ? 'w-4/5' : 'w-3/5'}`} />
              </div>
            ))}
          </div>
          <div className="mt-auto pt-3">
            <span className="h-9 rounded-lg bg-slate-700/70 flex items-center justify-center text-[11px] text-slate-400">
              Assinar
            </span>
          </div>
        </article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------
   Mapa id -> componente, para o preview da galeria
   ------------------------------------------------------------------ */
export const seaArtCardRenderers = {
  'hero-banner-card': HeroBannerCard,
  'quick-launcher-card': QuickLauncherCard,
  'masonry-creation-card': MasonryCreationCard,
  'model-checkpoint-card': ModelCheckpointCard,
  'studio-parameter-card': StudioParameterCard,
  'generation-output-card': GenerationOutputCard,
  'canvas-layer-card': CanvasLayerCard,
  'flow-node-card': FlowNodeCard,
  'workflow-template-card': WorkflowTemplateCard,
  'before-after-app-card': BeforeAfterAppCard,
  'character-portrait-card': CharacterPortraitCard,
  'training-dataset-card': TrainingDatasetCard,
  'collection-folder-card': CollectionFolderCard,
  'pricing-tier-card': PricingTierCard
};

/** Um unico card qualquer arquetipo, pela sua id. */
export function SeaArtCard({ type, ...rest }) {
  const Renderer = seaArtCardRenderers[type];
  if (!Renderer) return <SeaArtEmptyCard {...rest} />;
  return <Renderer {...rest} />;
}

/** Link de volta para a pagina que usa aquele arquetipo (quando existir rota). */
export function ArchetypeSource({ pages }) {
  if (!pages?.length) return null;
  return (
    <span className="text-[11px] text-slate-500">
      usado em: {pages.join(' · ')}
    </span>
  );
}

/** Rota local correspondente, quando o arquetipo ja tem pagina no popiplug. */
export const archetypeLocalRoute = {
  'model-checkpoint-card': '/models',
  'workflow-template-card': '/workflows',
  'pricing-tier-card': '/pt-pt/pricing',
  'collection-folder-card': '/app/collections'
};

export function ArchetypeLocalLink({ type, children = 'Ver no popiplug' }) {
  const href = archetypeLocalRoute[type];
  if (!href) return null;
  return (
    <Link href={href} className="text-indigo-400 hover:text-indigo-300 text-xs font-semibold">
      {children} &rarr;
    </Link>
  );
}
