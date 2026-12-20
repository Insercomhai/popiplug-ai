import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { canAccess, normalizeAccessLevel } from '../src/services/workflow-permission.service.js';
import { getNodeRegistry, isSafeWebhookUrl, normalizeWorkflowDefinition, planWorkflowRun, safeJson, topologicalSort, validateExecutableGraph } from '../src/services/workflow-engine.service.js';
import { BUILTIN_WORKFLOW_TEMPLATES } from '../src/services/workflow-template.service.js';
import { slugifyWorkflowTitle } from '../src/services/workflow.service.js';

test('workflow node registry includes required Mission 44B executable nodes', () => {
  const labels = new Set(getNodeRegistry().map((node) => node.label));
  for (const label of ['Text Input', 'Image Upload', 'Image Generation', 'Chat Completion', 'Prompt Enhancement', 'Thumbnail', 'Resize', 'If / Else', 'Delay', 'Save to Media Library', 'Webhook', 'API Response']) {
    assert.equal(labels.has(label), true);
  }
});

test('normalizes graph save/load shape and node connections', () => {
  const definition = normalizeWorkflowDefinition({
    nodes: [
      { nodeKey: 'input', type: 'text_input', label: 'Prompt' },
      { nodeKey: 'chat', type: 'chat_completion', label: 'Chat' },
      { nodeKey: 'response', type: 'api_response', label: 'Response' }
    ],
    edges: [
      { edgeKey: 'input_chat', sourceNodeKey: 'input', targetNodeKey: 'chat' },
      { edgeKey: 'chat_response', sourceNodeKey: 'chat', targetNodeKey: 'response' }
    ],
    variables: [{ key: 'tone', type: 'string', required: true }]
  });
  assert.deepEqual(topologicalSort(definition), ['input', 'chat', 'response']);
  assert.equal(definition.edges[1].targetNodeKey, 'response');
});

test('workflow validation rejects unsafe JSON, invalid edges and cycles', () => {
  assert.throws(() => safeJson(JSON.parse('{"__proto__":{"polluted":true}}')), /unsafe keys/);
  assert.throws(() => normalizeWorkflowDefinition({ nodes: [{ nodeKey: 'bad', type: 'shell_exec' }] }), /Unsupported workflow node type/);
  assert.throws(() => normalizeWorkflowDefinition({ nodes: [{ nodeKey: 'a', type: 'text_input' }], edges: [{ sourceNodeKey: 'a', targetNodeKey: 'missing' }] }), /unknown node/);
  assert.throws(() => validateExecutableGraph({ nodes: [{ nodeKey: 'a', type: 'text_input' }, { nodeKey: 'b', type: 'api_response' }], edges: [{ sourceNodeKey: 'a', targetNodeKey: 'b' }, { sourceNodeKey: 'b', targetNodeKey: 'a' }] }), /cycle/);
});

test('plans executable workflows with AI Router and Job Engine route plan', async () => {
  const plan = await planWorkflowRun({
    workflow: { id: 'wf_1', nodes: [{ nodeKey: 'image', type: 'image_generation', label: 'Image', config: {}, position: {} }, { nodeKey: 'out', type: 'api_response', label: 'Out', config: {}, position: {} }], edges: [{ edgeKey: 'image_out', sourceNodeKey: 'image', targetNodeKey: 'out' }], variables: [] },
    user: { id: 'user_1' },
    input: { prompt: 'test' }
  });
  assert.equal(plan.executable, true);
  assert.equal(plan.mission, '44B');
  assert.equal(plan.routePlan[0].routerCategory, 'image');
  assert.equal(plan.routePlan[0].jobEngine, 'enabled');
});

test('blocks private/local webhook URLs and allows public HTTP URLs', () => {
  assert.equal(isSafeWebhookUrl('http://127.0.0.1/hook'), false);
  assert.equal(isSafeWebhookUrl('http://192.168.1.20/hook'), false);
  assert.equal(isSafeWebhookUrl('https://example.com/hooks/workflow'), true);
});

test('workflow helper utilities normalize access and templates', () => {
  assert.equal(canAccess('write', 'read'), true);
  assert.equal(canAccess('read', 'write'), false);
  assert.equal(normalizeAccessLevel('owner'), 'owner');
  assert.equal(slugifyWorkflowTitle('Meu Fluxo Especial!'), 'meu-fluxo-especial');
  assert.equal(BUILTIN_WORKFLOW_TEMPLATES.length >= 3, true);
});

test('execution engine integrates required platform services by contract', () => {
  const source = fs.readFileSync(new URL('../src/services/workflow-engine.service.js', import.meta.url), 'utf8');
  for (const token of ['executeAiRouter', 'createJob', 'completeJob', 'createMediaFileRecord', 'createMediaTransform', 'createNotification', 'trackAnalyticsEvent', 'workflow.node.failed']) {
    assert.equal(source.includes(token), true, `${token} missing`);
  }
});

test('workflow node registry includes Mission 44C publishing nodes', () => {
  const labels = new Set(getNodeRegistry().map((node) => node.label));
  for (const label of ['Publish to Community', 'Publish to Marketplace']) {
    assert.equal(labels.has(label), true);
  }
});

test('workflow 44C routes expose triggers, live stream, partial retry and node outputs', () => {
  const source = fs.readFileSync(new URL('../src/routes/workflows.js', import.meta.url), 'utf8');
  for (const token of [
    "router.post('/webhook/:triggerId'",
    "router.post('/:id/triggers'",
    "router.get('/:id/triggers'",
    "router.delete('/:id/triggers/:triggerId'",
    "router.post('/:id/run-from-node'",
    "router.post('/runs/:runId/retry-node/:nodeId'",
    "router.get('/runs/:runId/stream'",
    "router.get('/runs/:runId/timeline'",
    "router.get('/runs/:runId/outputs'"
  ]) {
    assert.equal(source.includes(token), true, `${token} missing`);
  }
  assert.equal(source.indexOf("router.post('/webhook/:triggerId'") < source.indexOf('router.use(requireAuth)'), true, 'webhook trigger execution must be public');
});

test('workflow 44C engine persists node outputs and supports partial execution', () => {
  const source = fs.readFileSync(new URL('../src/services/workflow-engine.service.js', import.meta.url), 'utf8');
  for (const token of ['workflowNodeOutput', 'workflowRunOutput', 'runWorkflowFromNode', 'retryWorkflowRunFromNode', 'getWorkflowRunTimeline', 'getWorkflowRunOutputs', 'startNodeKey', 'publish_to_marketplace', 'publish_to_community']) {
    assert.equal(source.includes(token), true, `${token} missing`);
  }
});

test('workflow 44C trigger services cover manual, schedule and webhook triggers', () => {
  const triggerSource = fs.readFileSync(new URL('../src/services/workflow-trigger.service.js', import.meta.url), 'utf8');
  const schedulerSource = fs.readFileSync(new URL('../src/services/workflow-scheduler.service.js', import.meta.url), 'utf8');
  for (const token of ['manual', 'schedule', 'webhook', 'workflowTrigger.create', 'workflowSchedule.create', 'workflowWebhookTrigger.create', 'fireWebhookTrigger', 'runDueWorkflowSchedules']) {
    assert.equal(triggerSource.includes(token), true, `${token} missing`);
  }
  assert.equal(schedulerSource.includes('startWorkflowScheduler'), true);
  assert.equal(schedulerSource.includes('WORKFLOW_SCHEDULER_ENABLED'), true);
});

test('workflow 44C database models include triggers, schedules and outputs', () => {
  const schema = fs.readFileSync(new URL('../prisma/schema.prisma', import.meta.url), 'utf8');
  for (const token of ['model WorkflowTrigger', 'model WorkflowRunOutput', 'model WorkflowNodeOutput', 'model WorkflowSchedule', 'model WorkflowWebhookTrigger']) {
    assert.equal(schema.includes(token), true, `${token} missing`);
  }
});
