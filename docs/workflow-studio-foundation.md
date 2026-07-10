# Workflow Studio Foundation and Execution

Mission 44A added the Workflow Studio database, metadata APIs, templates, permissions and registry. Mission 44B turns that foundation into a usable no-code workflow system with a visual builder and real execution engine.

## Visual Builder Architecture

The visual builder lives in `frontend/components/WorkflowStudio.jsx` and is used by:

- `/workflows`
- `/workflows/new`
- `/workflows/[id]`
- `/workflows/templates`
- `/workflows/history`
- `/admin/workflows`

The builder page supports:

- Node palette grouped by registry category.
- Canvas node creation from click or drag-and-drop.
- Draggable node positioning.
- Double-click node connection flow.
- Node editor for label and JSON config.
- Graph save/load through the existing workflow update API.
- Server-side graph validation.
- Run workflow button.
- Run history and node-level execution logs.
- Workflow JSON export in `popiplug.workflow.v1` format.
- Template loading from `/api/workflows/templates`.

## Execution Engine

The execution engine is implemented in `backend/src/services/workflow-engine.service.js`.

Run flow:

1. Validate and normalize the graph.
2. Detect cycles and compute topological execution order.
3. Create a `workflow_runs` record with status `running`.
4. Create `workflow_logs` entries for run start, node start, node completion, node failure and run completion/failure.
5. Resolve workflow variables and templated values such as `{{input.prompt}}` or `{{node.input_1.text}}`.
6. Execute nodes in graph order.
7. Send AI nodes through AI Router and Job Engine.
8. Send supported media nodes through the media pipeline.
9. Save supported outputs through Storage.
10. Let Job Engine handle AI-node credit reservation/confirmation/refund.
11. Send notifications for completed/failed workflow runs.
12. Track analytics events for started/completed/failed runs.
13. Mark the run completed, failed or cancelled.

Node traces are stored in `workflow_logs.metadata` with `nodeKey`, node type, duration, output summary and retryability when a node fails.

## Supported Executable Nodes

Input:

- `text_input`
- `image_upload`

AI:

- `image_generation`
- `chat_completion`
- `prompt_enhancement`

Media:

- `thumbnail`
- `resize`

Logic:

- `if_else`
- `delay`

Output:

- `save_to_media_library`
- `webhook`
- `api_response`

Other registered node types remain available in the registry but are rejected by executable validation until implemented.

## API Reference

Workflow CRUD from 44A remains available:

- `GET /api/workflows`
- `GET /api/workflows/:id`
- `POST /api/workflows`
- `PUT /api/workflows/:id`
- `DELETE /api/workflows/:id`
- `POST /api/workflows/:id/duplicate`
- `POST /api/workflows/import`
- `GET /api/workflows/templates`

Mission 44B run APIs:

- `POST /api/workflows/:id/validate`: validate executable graph and return execution order.
- `POST /api/workflows/:id/run`: execute a workflow and return the created run.
- `GET /api/workflows/:id/runs`: list workflow runs with logs.
- `GET /api/workflows/runs/:runId`: get one run with logs.
- `GET /api/workflows/runs/:runId/logs`: get run logs.
- `POST /api/workflows/runs/:runId/retry`: retry a failed or cancelled run.
- `POST /api/workflows/runs/:runId/cancel`: cancel a non-terminal run.

Admin APIs:

- `GET /api/admin/workflows`: workflows, recent runs, failed run count, node failure count, durations and owners.
- `POST /api/admin/workflows/runs/:runId/retry`: admin retry using the run owner for execution context.
- `POST /api/admin/workflows/runs/:runId/cancel`: admin cancel with audit logging.

## Security Rules

- Workflow CRUD still requires existing authentication.
- Workflow reads and writes use ownership and workflow permissions.
- Admin access uses existing `requireAdminPermission` RBAC.
- Graph validation rejects unsafe JSON keys, unknown node types, invalid edge references, duplicate keys and cycles.
- `WORKFLOW_MAX_NODES` controls max nodes, default `100`.
- `WORKFLOW_MAX_EXECUTION_MS` controls total run timeout, default `120000` ms.
- `WORKFLOW_MAX_DELAY_MS` caps delay nodes, default `5000` ms.
- Webhook nodes only allow HTTP/HTTPS URLs and block localhost, loopback, link-local, RFC1918 private ranges and local/internal hostnames.
- Every run and every node execution is logged to `workflow_logs`.
- Failed node logs include `retryable: true`; retry is run-level in this mission.
- AI work goes through AI Router and Job Engine; workflow code does not call providers directly.
- Media work goes through the media pipeline and storage helpers.

## Troubleshooting

- `workflow_cycle_detected`: remove cyclic edges from the visual canvas.
- `workflow_node_not_executable`: the node exists in the registry but is not yet implemented by the execution engine.
- `workflow_webhook_url_blocked`: use a public HTTPS endpoint, not a private or local URL.
- `workflow_variable_required`: provide the missing variable in run input.
- `workflow_execution_timeout`: reduce graph size, AI work or delay durations, or raise `WORKFLOW_MAX_EXECUTION_MS`.
- AI node failures should also be inspected in Job Engine logs because AI nodes create Job Engine jobs.

## Current Limitations

- Canvas edges are represented as labeled connection chips; full bezier edge rendering can be refined later.
- Retry is currently run-level, with failed node identity captured in logs.
- Long-running async provider polling remains delegated to existing Job Engine/provider async infrastructure.
- Only the listed node subset is executable in 44B.

## Next Recommended Mission

Mission 44C should add richer canvas ergonomics, node-specific config panels, live run streaming, partial retry from failed node, scheduled/trigged workflows, marketplace/community publishing nodes and multi-user collaboration/commenting.

## Mission 44C Advanced Studio UX and Triggers

Mission 44C adds the professional automation-tool layer on top of the 44A foundation and 44B execution engine.

### Advanced Canvas UX

The workflow detail page now includes:

- Zoom controls with reset.
- Pan controls.
- SVG bezier edge rendering between connected nodes.
- A minimap for large graphs.
- Node-specific configuration fields for supported executable and publishing nodes.
- A live run panel connected to the workflow run stream endpoint.
- Timeline and output preview panels backed by run output APIs.
- Run-from-selected-node and retry-selected-node actions.
- Trigger settings for manual, scheduled and webhook triggers.
- Marketplace/community publishing node configuration.

### Trigger System

Trigger records are stored in `workflow_triggers`. Schedule-specific state is stored in `workflow_schedules`; webhook-specific state is stored in `workflow_webhook_triggers`.

Supported trigger types:

- `manual`: a saved trigger record for manual operator runs.
- `schedule`: interval-based scheduler execution with `nextRunAt` tracking.
- `webhook`: public inbound execution through a trigger-specific URL with optional shared secret validation.

The scheduler starts with the backend unless `WORKFLOW_SCHEDULER_ENABLED=false` is set. `WORKFLOW_SCHEDULER_INTERVAL_MS` controls poll frequency and defaults to 60000 ms.

### Live Run Streaming

`GET /api/workflows/runs/:runId/stream` emits Server-Sent Events for workflow logs and final run status. Every node writes start, completion/failure, duration and output summary logs. Clients can use the timeline endpoint for a durable polling fallback.

### Partial Retry and Run From Node

The engine accepts `startNodeKey` and executes the graph from that node forward in topological order. This powers:

- `POST /api/workflows/:id/run-from-node`
- `POST /api/workflows/runs/:runId/retry-node/:nodeId`

Partial retries create a new auditable run using the original run input and the selected failed node as the starting point.

### Node Outputs

Node-level outputs are persisted to `workflow_node_outputs`; aggregate run outputs are persisted to `workflow_run_outputs`. Output preview data is intentionally summarized so large payloads and media records are inspectable without dumping full provider responses into the UI.

### Publishing Integrations

The execution registry now supports:

- `publish_to_marketplace`
- `publish_to_community`

These nodes write auditable outputs and call optional marketplace/community Prisma delegates when those product models are available. They do not bypass existing platform storage, workflow logs or analytics.

### Mission 44C API Reference

- `POST /api/workflows/:id/triggers`: create manual, schedule or webhook trigger.
- `GET /api/workflows/:id/triggers`: list workflow triggers.
- `DELETE /api/workflows/:id/triggers/:triggerId`: delete trigger and associated schedule/webhook state.
- `POST /api/workflows/:id/run-from-node`: start a run from a selected node.
- `POST /api/workflows/runs/:runId/retry-node/:nodeId`: retry a failed run from a selected node.
- `GET /api/workflows/runs/:runId/stream`: stream live run events with SSE.
- `GET /api/workflows/runs/:runId/timeline`: return durable timeline events and node output summaries.
- `GET /api/workflows/runs/:runId/outputs`: return run and node output previews.
- `POST /api/workflows/webhook/:triggerId`: execute an active webhook trigger.

### Additional Security Rules

- Trigger management requires authenticated workflow access.
- Webhook trigger execution is public by design, but optional secrets are hashed and validated using `x-workflow-secret` or `x-popiplug-workflow-secret`.
- Partial retry and run-from-node still use workflow permission checks and graph validation.
- Node outputs are persisted as safe JSON with size/depth limits.
- Webhook output nodes still block private, local and internal URLs.

### Troubleshooting 44C

- If live streaming does not connect in a localStorage-token-only browser session, use timeline polling or cookie-backed auth for SSE.
- If scheduled triggers do not run, verify `WORKFLOW_SCHEDULER_ENABLED` and the backend process clock.
- If webhook triggers return 403, check the shared secret header.
- If retry-from-node fails, confirm the node still exists in the saved workflow graph and the graph remains acyclic.

### Updated Limitations

- Canvas editing is advanced enough for node layout, connections and runs, but full collaborative editing is not implemented.
- Scheduled triggers support interval execution; cron expressions are stored for compatibility but not fully parsed yet.
- SSE streaming depends on the deployment auth mode because browser `EventSource` cannot attach arbitrary authorization headers.
- Publishing nodes provide integration hooks and outputs; deeper marketplace/community moderation workflows should be a follow-up mission.
