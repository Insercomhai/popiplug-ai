import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { workspaceContext } from '../middleware/workspace-context.middleware.js';
import { requireAdminPermission } from '../services/admin.service.js';
import { cancelWorkflowRun, createPlannedWorkflowRun, executeWorkflowRun, getNodeRegistry, getWorkflowRun, getWorkflowRunOutputs, getWorkflowRunTimeline, listWorkflowRuns, retryWorkflowRun, retryWorkflowRunFromNode, runWorkflowFromNode, validateExecutableGraph } from '../services/workflow-engine.service.js';
import { listWorkflowTemplates } from '../services/workflow-template.service.js';
import { createWorkflow, createWorkflowFromTemplate, deleteWorkflow, duplicateWorkflow, getWorkflow, importWorkflow, listWorkflows, updateWorkflow, updateWorkflowPermission } from '../services/workflow.service.js';
import { createWorkflowTrigger, deleteWorkflowTrigger, fireWebhookTrigger, listWorkflowTriggers } from '../services/workflow-trigger.service.js';

const router = Router();

router.post('/webhook/:triggerId', async (req, res, next) => {
  try { res.status(202).json({ run: await fireWebhookTrigger({ triggerId: req.params.triggerId, body: req.body || {}, headers: req.headers || {} }) }); } catch (error) { next(error); }
});

router.use(requireAuth);
router.use(workspaceContext({ optional: false }));

router.get('/templates', async (req, res, next) => {
  try { res.json({ templates: await listWorkflowTemplates({ query: req.query }), nodeRegistry: getNodeRegistry() }); } catch (error) { next(error); }
});

router.get('/registry/nodes', async (req, res) => {
  res.json({ nodeRegistry: getNodeRegistry() });
});

router.get('/admin', requireAdminPermission('workflows.read'), async (req, res, next) => {
  try {
    const { adminListWorkflows } = await import('../services/workflow.service.js');
    res.json(await adminListWorkflows({ query: req.query }));
  } catch (error) { next(error); }
});


router.get('/runs/:runId/stream', async (req, res, next) => {
  try {
    await getWorkflowRun(req.params.runId, { user: req.user, admin: false });
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
    let lastId = '';
    const send = async () => {
      const run = await getWorkflowRun(req.params.runId, { user: req.user, admin: false }).catch(() => null);
      if (!run) return;
      for (const log of run.logs || []) {
        if (lastId && log.id <= lastId) continue;
        lastId = log.id;
        res.write(`event: workflow-log\ndata: ${JSON.stringify(log)}\n\n`);
      }
      if (['completed', 'failed', 'cancelled'].includes(run.status)) {
        res.write(`event: workflow-run\ndata: ${JSON.stringify({ status: run.status, runId: run.id })}\n\n`);
        clearInterval(timer);
        res.end();
      }
    };
    const timer = setInterval(send, 1500);
    req.on('close', () => clearInterval(timer));
    await send();
  } catch (error) { next(error); }
});

router.get('/runs/:runId/timeline', async (req, res, next) => {
  try { res.json(await getWorkflowRunTimeline(req.params.runId, { user: req.user, admin: false })); } catch (error) { next(error); }
});

router.get('/runs/:runId/outputs', async (req, res, next) => {
  try { res.json(await getWorkflowRunOutputs(req.params.runId, { user: req.user, admin: false })); } catch (error) { next(error); }
});

router.post('/runs/:runId/retry-node/:nodeId', async (req, res, next) => {
  try { res.status(202).json({ run: await retryWorkflowRunFromNode(req.params.runId, req.params.nodeId, { user: req.user, admin: false }) }); } catch (error) { next(error); }
});
router.get('/runs/:runId', async (req, res, next) => {
  try { res.json({ run: await getWorkflowRun(req.params.runId, { user: req.user, admin: false }) }); } catch (error) { next(error); }
});

router.get('/runs/:runId/logs', async (req, res, next) => {
  try {
    const run = await getWorkflowRun(req.params.runId, { user: req.user, admin: false });
    res.json({ logs: run.logs || [] });
  } catch (error) { next(error); }
});

router.post('/runs/:runId/retry', async (req, res, next) => {
  try { res.status(202).json({ run: await retryWorkflowRun(req.params.runId, { user: req.user, admin: false }) }); } catch (error) { next(error); }
});

router.post('/runs/:runId/cancel', async (req, res, next) => {
  try { res.json({ run: await cancelWorkflowRun(req.params.runId, { user: req.user, admin: false }) }); } catch (error) { next(error); }
});

router.get('/', async (req, res, next) => {
  try { res.json({ workflows: await listWorkflows({ user: req.user, query: req.query, workspace: req.workspace }) }); } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const workflow = req.body.templateSlug ? await createWorkflowFromTemplate({ user: req.user, templateSlug: req.body.templateSlug, workspace: req.workspace }) : await createWorkflow({ user: req.user, body: req.body, workspace: req.workspace });
    res.status(201).json({ workflow });
  } catch (error) { next(error); }
});

router.post('/import', async (req, res, next) => {
  try { res.status(201).json({ workflow: await importWorkflow({ user: req.user, body: req.body, workspace: req.workspace }) }); } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try { res.json({ workflow: await getWorkflow({ id: req.params.id, user: req.user, workspace: req.workspace }) }); } catch (error) { next(error); }
});

router.put('/:id', async (req, res, next) => {
  try { res.json({ workflow: await updateWorkflow({ id: req.params.id, user: req.user, body: req.body, workspace: req.workspace }) }); } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try { res.json({ workflow: await deleteWorkflow({ id: req.params.id, user: req.user, workspace: req.workspace }) }); } catch (error) { next(error); }
});

router.post('/:id/duplicate', async (req, res, next) => {
  try { res.status(201).json({ workflow: await duplicateWorkflow({ id: req.params.id, user: req.user, workspace: req.workspace }) }); } catch (error) { next(error); }
});

router.post('/:id/permissions', async (req, res, next) => {
  try { res.json({ permission: await updateWorkflowPermission({ workflowId: req.params.id, user: req.user, body: req.body }) }); } catch (error) { next(error); }
});


router.post('/:id/triggers', async (req, res, next) => {
  try {
    const workflow = await getWorkflow({ id: req.params.id, user: req.user, required: 'owner', workspace: req.workspace });
    res.status(201).json({ trigger: await createWorkflowTrigger({ workflow, user: req.user, body: req.body }) });
  } catch (error) { next(error); }
});

router.get('/:id/triggers', async (req, res, next) => {
  try {
    const workflow = await getWorkflow({ id: req.params.id, user: req.user, required: 'read', workspace: req.workspace });
    res.json({ triggers: await listWorkflowTriggers(workflow) });
  } catch (error) { next(error); }
});

router.delete('/:id/triggers/:triggerId', async (req, res, next) => {
  try {
    const workflow = await getWorkflow({ id: req.params.id, user: req.user, required: 'owner', workspace: req.workspace });
    res.json({ result: await deleteWorkflowTrigger({ workflow, triggerId: req.params.triggerId }) });
  } catch (error) { next(error); }
});

router.post('/:id/run-from-node', async (req, res, next) => {
  try {
    const workflow = await getWorkflow({ id: req.params.id, user: req.user, required: 'read', workspace: req.workspace });
    const version = workflow.versions?.[0] || null;
    res.status(202).json({ run: await runWorkflowFromNode({ workflow, version, user: req.user, nodeKey: req.body.nodeId || req.body.nodeKey, input: req.body.input || {} }) });
  } catch (error) { next(error); }
});
router.post('/:id/validate', async (req, res, next) => {
  try {
    const workflow = await getWorkflow({ id: req.params.id, user: req.user, required: 'read', workspace: req.workspace });
    const validation = validateExecutableGraph(req.body.definition || { nodes: workflow.nodes || [], edges: workflow.edges || [], variables: workflow.variables || [] });
    res.json({ valid: true, order: validation.order, nodeCount: validation.definition.nodes.length });
  } catch (error) { next(error); }
});

router.post('/:id/run', async (req, res, next) => {
  try {
    const workflow = await getWorkflow({ id: req.params.id, user: req.user, required: 'read', workspace: req.workspace });
    const version = workflow.versions?.[0] || null;
    res.status(202).json({ run: await executeWorkflowRun({ workflow, version, user: req.user, input: req.body.input || {} }) });
  } catch (error) { next(error); }
});

router.get('/:id/runs', async (req, res, next) => {
  try {
    const workflow = await getWorkflow({ id: req.params.id, user: req.user, required: 'read', workspace: req.workspace });
    res.json({ runs: await listWorkflowRuns({ workflow, user: req.user, query: req.query }) });
  } catch (error) { next(error); }
});

router.post('/:id/runs/plan', async (req, res, next) => {
  try {
    const workflow = await getWorkflow({ id: req.params.id, user: req.user, required: 'read', workspace: req.workspace });
    const version = workflow.versions?.[0] || null;
    res.status(202).json(await createPlannedWorkflowRun({ workflow, version, user: req.user, input: req.body.input || {} }));
  } catch (error) { next(error); }
});

export default router;


