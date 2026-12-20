import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const exists = (file) => fs.existsSync(path.join(root, file));
const failures = [];
function assert(condition, message) { if (!condition) failures.push(message); }

const rootLayout = read('app/layout.jsx');
const appPage = read('app/app/page.jsx');
const appImagePage = read('app/app/image/page.jsx');
const appPromptPage = read('app/app/prompt/page.jsx');
const workflowsPage = read('app/workflows/page.jsx');
const workflowNewPage = read('app/workflows/new/page.jsx');
const creatorPage = read('app/creator/page.jsx');
const governancePage = read('app/enterprise/governance/page.jsx');
const operationsPage = read('app/enterprise/operations/page.jsx');
const appShell = read('components/AppShell.jsx');
const liveCamera = read('app/pt-pt/live-camera/page.jsx');

assert(!rootLayout.includes('AppShell'), 'Root layout must stay neutral and not render AppShell globally.');
assert(!exists('app/app/layout.jsx'), '/app/app/layout.jsx must not exist; it collides globally in Docker/Linux builds.');
for (const layout of ['app/workflows/layout.jsx', 'app/creator/layout.jsx', 'app/enterprise/layout.jsx']) {
  assert(!exists(layout), `${layout} must not exist; direct page wrappers avoid shell hoisting.`);
}
for (const [name, source] of Object.entries({ appPage, appImagePage, appPromptPage, workflowsPage, workflowNewPage, creatorPage, governancePage, operationsPage })) {
  assert(source.includes('<AppShell>'), `${name} must render AppShell directly.`);
}
assert(appShell.includes('appShellV2'), 'Canonical AppShell V2 classes missing.');
assert(!appShell.includes('framer-motion'), 'AppShell should not depend on legacy animation shell.');
assert(liveCamera.includes('liveCameraExperience'), 'Live camera route must render dedicated page.');
assert(liveCamera.includes('getUserMedia'), 'Live camera route must handle browser camera permissions.');
assert(!exists('app/pt-pt/layout.jsx'), 'Portuguese immersive/marketing routes must not inherit a shared AppShell layout.');
assert(!exists('middleware.js'), 'Middleware path shell routing must not be used for Mission 53 shell selection.');
assert(!exists('vite.config.ts'), 'Vite config should not exist in active frontend root.');
assert(!exists('src'), 'frontend/src should not be used by active Next frontend.');
assert(!exists('index.html'), 'Vite index.html should not exist in active frontend root.');

if (failures.length) {
  console.error(failures.map((item) => `- ${item}`).join('\n'));
  process.exit(1);
}
console.log('Mission 53 shell checks passed.');
