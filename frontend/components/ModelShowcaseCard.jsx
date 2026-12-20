'use client';

/**
 * ModelShowcaseCard — card de modelo com COR, IMAGEM e VÍDEO.
 *
 * Dois desenhos, o mesmo componente:
 *   variant="grid"  grade 3:4 vertical, fundo escuro  -> /models
 *   variant="row"   linha horizontal, fundo claro     -> /app/models
 *
 * Estrutura seguindo o arquétipo "Model Checkpoint / LoRA Card" (3:4)
 * da auditoria do SeaArt (reference\seaart-model): slot de tipo no
 * canto superior esquerdo, slot de estado no superior direito,
 * avatar + nome por cima da media, rodapé com métricas.
 *
 * Cores dinâmicas vão em `style` (inline) porque o Tailwind só gera
 * utilidades que encontra escritas no código — um `bg-[${cor}]` em
 * template literal nunca seria compilado. Layout fica no Tailwind.
 */

import { readTheme, showcaseMedia } from '../lib/modelShowcase';

const familyBadge = {
  Imagem: 'IMG',
  Video: 'VID',
  Roadmap: 'NOVO'
};

export function Media({ media, theme, className, sizes }) {
  if (media.video) {
    return (
      <video
        className={className}
        src={media.video}
        poster={media.cover || undefined}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
      />
    );
  }
  if (media.cover) {
    return <img className={className} src={media.cover} alt="" aria-hidden="true" />;
  }
  return (
    <div
      className={className}
      style={{
        background: `radial-gradient(120% 90% at 20% 10%, rgba(${theme.glow},.85), transparent 60%), linear-gradient(150deg, rgba(${theme.glow},.55), #0e1118 70%)`
      }}
    />
  );
}

/* ------------------------------------------------------------------
   Grade — cartão vertical 3:4 (fundo escuro)
   ------------------------------------------------------------------ */
function GridCard({ model, theme, media, selected }) {
  const family = familyBadge[model.family] || model.family || 'MODEL';

  return (
    <>
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#0E1118]">
        <Media
          media={media}
          theme={theme}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
        />

        {/* tinta da cor do modelo */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: `linear-gradient(145deg, rgba(${theme.glow},.60), transparent 55%)`, mixBlendMode: 'soft-light' }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.04) 32%, rgba(0,0,0,.90) 100%)' }}
        />

        {/* slot de tipo (topo-esquerda) + slot de estado (topo-direita) */}
        <span
          className="absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[10px] font-black tracking-wider"
          style={{ background: theme.accent, color: '#0b0d12' }}
        >
          {family}
        </span>
        <span className="absolute right-2.5 top-2.5 rounded-full border border-white/25 bg-black/45 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
          {model.quality || model.status}
        </span>

        {/* avatar (imagem) + nome */}
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-2.5 p-3">
          <span
            className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-white/25"
            style={{ boxShadow: `0 0 16px rgba(${theme.glow},.8)` }}
          >
            <Media media={media} theme={theme} className="h-full w-full object-cover" />
          </span>
          <span className="min-w-0 flex-1">
            <strong className="block truncate text-[15px] font-extrabold leading-tight text-white">{model.name}</strong>
            <span className="block truncate text-[11px] text-white/65">{model.provider}</span>
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 p-3.5">
        <p className="line-clamp-2 text-[12px] leading-relaxed text-slate-400">{model.description}</p>

        <div className="flex flex-wrap gap-1.5">
          {(model.routes || []).slice(0, 3).map((route) => (
            <span
              key={route}
              className="rounded-md border px-1.5 py-0.5 text-[10px]"
              style={{ borderColor: `rgba(${theme.glow},.42)`, background: `rgba(${theme.glow},.12)`, color: theme.accent }}
            >
              {route}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px]">
          <span className="font-semibold text-slate-300">
            {model.credits > 0 ? `${model.credits} créditos` : 'Grátis'}
          </span>
          {Array.isArray(model.meta) && model.meta.length ? (
            <span className="flex items-center gap-3 text-slate-500">
              {model.meta.map((entry) => <span key={entry}>{entry}</span>)}
            </span>
          ) : (
            <span className="flex items-center gap-3 text-slate-500">
              <span>▶ {model.runs}</span>
              <span>♥ {model.likes}</span>
            </span>
          )}
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------
   Linha — card horizontal (fundo claro, painel /app/models)
   ------------------------------------------------------------------ */
function RowCard({ model, theme, media, selected }) {
  const family = familyBadge[model.family] || model.family || 'MODEL';

  return (
    <>
      <span className="relative block h-[76px] w-[108px] shrink-0 overflow-hidden rounded-lg bg-[#0E1118]">
        <Media
          media={media}
          theme={theme}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.08]"
        />
        <span
          className="pointer-events-none absolute inset-0"
          style={{ background: `linear-gradient(135deg, rgba(${theme.glow},.50), transparent 62%)` }}
        />
        <span
          className="absolute bottom-1 left-1 rounded px-1 py-px text-[9px] font-black tracking-wide"
          style={{ background: theme.accent, color: '#0b0d12' }}
        >
          {family}
        </span>
      </span>

      <span className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <span className="flex items-center gap-2">
          <strong className="truncate text-[13px] font-extrabold text-slate-900">{model.name}</strong>
          <span
            className="shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold"
            style={{ background: `rgba(${theme.glow},.16)`, color: theme.ink }}
          >
            {model.status}
          </span>
          <span className="ml-auto shrink-0 text-[10px] font-semibold text-slate-400">{model.cost}</span>
        </span>

        <span className="line-clamp-2 text-[11px] leading-snug text-slate-500">{model.description}</span>

        <span className="flex flex-wrap gap-1">
          {(model.routes || []).slice(0, 3).map((route) => (
            <span
              key={route}
              className="rounded border px-1 py-px text-[9px] font-medium"
              style={{ borderColor: `rgba(${theme.glow},.45)`, color: theme.ink }}
            >
              {route}
            </span>
          ))}
        </span>
      </span>

      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[3px] transition-all duration-300"
        style={{
          background: selected ? theme.accent : `rgba(${theme.glow},.35)`,
          opacity: selected ? 1 : 0.5
        }}
      />
    </>
  );
}

/* ------------------------------------------------------------------
   Raiz
   ------------------------------------------------------------------ */
export default function ModelShowcaseCard({
  model,
  variant = 'grid',
  href,
  selected = false,
  onSelect,
  tone = 'dark'
}) {
  const theme = readTheme(model.theme);
  const media = showcaseMedia(model);

  const isLink = Boolean(href);
  const Root = isLink ? 'a' : 'button';

  const shell = variant === 'grid'
    ? 'group relative flex w-full flex-col overflow-hidden rounded-2xl border transition-all duration-300 hover:-translate-y-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-0'
    : 'group relative flex w-full items-stretch gap-3 overflow-hidden rounded-xl border p-2 pl-3 text-left transition-all duration-200 hover:-translate-y-0.5 focus:outline-none';

  const darkShell = variant === 'grid';
  const style = darkShell
    ? {
        borderColor: selected ? theme.accent : 'rgba(255,255,255,.10)',
        background: '#131720',
        boxShadow: selected
          ? `0 0 0 1px ${theme.accent}, 0 26px 54px -26px rgba(${theme.glow},.95)`
          : `0 18px 42px -32px rgba(${theme.glow},.75)`
      }
    : {
        borderColor: selected ? theme.accent : 'rgba(15,23,42,.14)',
        background: selected ? '#ffffff' : '#f8fafc',
        boxShadow: selected
          ? `0 0 0 1px ${theme.accent}, 0 12px 26px -16px rgba(${theme.glow},.85)`
          : '0 1px 2px rgba(15,23,42,.05)'
      };

  const body = variant === 'grid'
    ? <GridCard model={model} theme={theme} media={media} selected={selected} />
    : <RowCard model={model} theme={theme} media={media} selected={selected} />;

  if (isLink) {
    return (
      <a href={href} className={shell} style={style}>
        {body}
      </a>
    );
  }

  return (
    <button type="button" className={shell} style={style} onClick={onSelect} aria-pressed={selected}>
      {body}
    </button>
  );
}
