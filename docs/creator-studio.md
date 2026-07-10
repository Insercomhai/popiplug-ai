# AI Creator Studio

Mission 45 makes Creator Studio the primary PopiPlug AI workspace. It unifies prompts, styles, generation, assets, dashboard widgets and PopiPlug Copilot while reusing the existing platform architecture from Missions 1-44C.

## Architecture

Frontend entry points:

- `/creator`
- `/prompts`
- `/prompts/library`
- `/prompts/templates`
- `/styles`
- `/assets`
- `/assistant`
- `/dashboard`

Backend services:

- `creator.service.js`: creator profile and dashboard widgets.
- `prompt.service.js`: Prompt Studio Pro CRUD, prompt history, versions, optimizer, translator contract and negative prompt builder.
- `style.service.js`: Style Studio presets, categories and custom user styles.
- `asset-manager.service.js`: unified creator assets, folders, favorites, sharing metadata and storage integration.
- `assistant.service.js`: PopiPlug Copilot planning, workflow creation, prompt creation and generation launch through Job Engine.

## Prompt Studio Pro

Prompt Studio supports image, video, music, voice, avatar, chat and workflow prompts. Prompts are stored in `prompt_templates`, grouped through `prompt_collections`, and audited in `prompt_history`. Updates increment prompt version and keep a version snapshot.

Security rules:

- Prompts belong to an owner.
- Public/community/marketplace prompts can be listed by other users.
- Unsafe prompt content such as script injection and prototype pollution markers is rejected.
- Prompt history is written for create, update and delete operations.

## Style Studio

Style Studio stores reusable style presets in `style_presets` with optional categories in `style_categories`. Built-in presets cover Pixar, anime, realistic, cartoon, cinematic, lighting, camera, lens, pose, face, background and color workflows. Users can save custom styles with private, shared, public, marketplace or community visibility.

## Generation Studio

Generation Studio uses PopiPlug Copilot as the orchestration layer. A generation request is translated into:

1. Prompt plan.
2. Model category and operation.
3. Parameters such as quality, seed and batch size.
4. Credit estimate using Billing/Credits helpers.
5. Optional workflow definition in Workflow Studio.
6. Job Engine job creation.

The Job Engine remains responsible for AI Router invocation, provider fallback, credit reservation/confirmation/refund, notifications, async provider handling and storage finalization.

## Asset Manager

Creator assets are stored in `creator_assets` and can reference existing platform objects:

- `mediaFileId`
- `workflowId`
- `promptId`
- `templateId`
- `modelId`

Folders live in `creator_folders`; favorites live in `creator_favorites`. Media access is validated through the existing Storage service and does not duplicate media-library ownership rules.

## Creator Dashboard

`GET /api/creator/dashboard` returns widgets for:

- Credits
- Usage and storage
- Active jobs
- Workflow runs
- Recent assets
- Notifications
- Marketplace sales
- Community activity
- AI usage analytics

Dashboard metrics reuse Storage, Job Engine, Workflow Studio, Notifications and Analytics data.

## PopiPlug Copilot

Copilot accepts natural language such as `Create a Pixar astronaut video.` It infers modality and operation, builds an optimized prompt, estimates credits, can create a workflow, saves a prompt, and launches a Job Engine job.

Copilot writes audit records to `assistant_sessions` and `assistant_messages`.

## API Reference

- `GET /api/creator/dashboard`
- `GET /api/prompts`
- `POST /api/prompts`
- `PUT /api/prompts/:id`
- `DELETE /api/prompts/:id`
- `POST /api/prompts/optimize`
- `POST /api/prompts/translate`
- `GET /api/styles`
- `POST /api/styles`
- `PUT /api/styles/:id`
- `DELETE /api/styles/:id`
- `GET /api/assets`
- `POST /api/assets`
- `PUT /api/assets/:id`
- `DELETE /api/assets/:id`
- `POST /api/assets/folders`
- `POST /api/assets/favorites`
- `POST /api/assistant/chat`
- `POST /api/assistant/generate`

## Database Models

- `creator_profiles`
- `prompt_templates`
- `prompt_collections`
- `prompt_history`
- `style_presets`
- `style_categories`
- `creator_assets`
- `creator_favorites`
- `creator_folders`
- `assistant_sessions`
- `assistant_messages`

## Security

- All Creator Studio APIs require existing authentication.
- Prompt/style/asset mutation requires ownership.
- Asset records validate linked media through Storage access rules.
- Folder permissions are stored for sharing workflows and can be enforced by later collaboration features.
- Assistant messages and generation launches are audited.
- Generation limits and credit costs use existing Billing/Credits and Job Engine controls.
- Prompt validation rejects unsafe JSON/script/prototype markers.

## Troubleshooting

- If generation does not produce media immediately, inspect the created Job Engine job and provider async status.
- If a linked media asset is rejected, confirm the current user owns or can access the media file.
- If assistant generation creates a workflow but the job fails, inspect Job Engine logs and AI Router audit attempts.
- If dashboard widgets are empty, confirm migrations are applied and the user has generated jobs/assets.

## Known Limitations

- Prompt translation is prepared as a contract and does not yet call a dedicated translation model directly.
- Style categories are seeded lazily by the style listing service.
- Folder permission metadata is stored, but advanced team collaboration enforcement is a follow-up.
- Copilot launches generation through Job Engine and does not synchronously wait for provider completion.

## Next Recommended Mission

Mission 46 should add collaboration and production polish: team folders, comments, approval flows, prompt/style marketplace submission review, real-time job updates in Creator Studio, and end-to-end Playwright coverage for the full creator journey.