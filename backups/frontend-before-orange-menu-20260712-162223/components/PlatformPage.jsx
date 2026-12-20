import { PlatformCard, PlatformSection } from './PlatformPrimitives';
import { routeCatalog, subdomainMap } from '../lib/navigation';

const featureCopy = {
  models: ['Model registry', 'Compare video, image, avatar and agent engines from one operational surface.'],
  marketplace: ['Template marketplace', 'Discover production-ready effects, campaign flows, agents and studio modules.'],
  gallery: ['Community gallery', 'Browse recent predictions, published assets and remix-ready examples.'],
  developers: ['Developer portal', 'Integrate PopiPlug AI with API keys, webhooks and deployment guides.'],
  docs: ['Documentation', 'Operate the platform, configure subdomains and connect providers safely.'],
  resources: ['Resource center', 'Guides, launch checklists and workflow references for creators and teams.'],
  company: ['Company', 'Brand, governance and operating principles for the PopiPlug AI platform.'],
  plans: ['Plans', 'Manage subscriptions, credit packages and commercial limits.'],
  billing: ['Billing center', 'Invoices, payment status and workspace billing controls.'],
  support: ['Support', 'Support channels for account, billing, API and production incidents.'],
  help: ['Help center', 'Self-service answers and product guidance.'],
  status: ['Status', 'Operational status for frontend, API, storage and providers.'],
  admin: ['Admin', 'Administrative surface for platform operations.'],
  account: ['Account', 'User profile, security and workspace preferences.']
};

export default function PlatformPage({ slug }) {
  const route = routeCatalog.find((item) => item.href === `/${slug}`) || { title: featureCopy[slug]?.[0] || 'PopiPlug AI', description: featureCopy[slug]?.[1] || 'PopiPlug AI platform route.' };
  const [featureTitle] = featureCopy[slug] || [route.title, route.description];

  return (
    <main className="platformRoutePage">
      <section className="platformRouteHero">
        <span>POPIPLUG AI PLATFORM</span>
        <h1>{route.title}</h1>
        <p>{route.description}</p>
        <div>
          <a href="/app">Open Studio</a>
          <a href="/docs">View Docs</a>
        </div>
      </section>

      <PlatformSection eyebrow="Architecture" title={featureTitle}>
        <div className="platformRouteGrid">
          <PlatformCard title="Global navigation">Unified desktop, mobile, sidebar and breadcrumb navigation is active across public routes.</PlatformCard>
          <PlatformCard title="Official domains">Every public route maps back to the PopiPlug AI domain architecture.</PlatformCard>
          <PlatformCard title="Reusable UI">Pages use shared section and card primitives for consistent spacing, typography and motion.</PlatformCard>
        </div>
      </PlatformSection>

      <PlatformSection eyebrow="Domains" title="Official PopiPlug AI subdomains">
        <div className="platformDomainGrid">
          {subdomainMap.slice(0, 12).map(([host, purpose]) => (
            <article key={host}>
              <strong>{host}</strong>
              <span>{purpose}</span>
            </article>
          ))}
        </div>
      </PlatformSection>
    </main>
  );
}
