# AI Image Generation Engine

Mission 35 makes `/api/image` the official image generation service for PopiPlug AI. Image requests go through the Model Hub, AI Router, Job Engine and Storage. Provider adapters are never called directly by image business logic.

## Architecture

Flow:

`User -> Image Engine -> AI Model Hub -> AI Router -> Job Engine -> Storage -> Community / Marketplace -> User`

Core files:

- `backend/src/services/image-engine.service.js`
- `backend/src/routes/image.js`
- `frontend/components/ImageEngineWorkspace.jsx`

## Generation Pipeline

1. Validate operation and parameters.
2. Moderate prompt and input metadata.
3. Optionally enhance prompt through the AI Router-backed planner.
4. Select image model from the Model Hub registry.
5. Submit an asynchronous Job Engine job.
6. Job Engine reserves credits and later executes through AI Router.
7. Job completion stores outputs through the media storage system.
8. Image history stores prompt, model, provider, seed, resolution, credits and metadata.
9. User can publish eligible generations to Community or Marketplace.

## Supported Operations

- Text to Image: `POST /api/image/generate`
- Image Editing: `POST /api/image/edit`
- Upscaling: `POST /api/image/upscale`
- Background Removal: `POST /api/image/remove-background`
- Background Replacement: `POST /api/image/replace-background`
- Inpainting: `POST /api/image/inpaint`
- Outpainting: `POST /api/image/outpaint`
- Variations: `POST /api/image/variation`

Read endpoints:

- `GET /api/image/jobs/:id`
- `GET /api/image/history`
- `GET /api/image/styles`
- `GET /api/image/models`

Publishing:

- `POST /api/image/history/:id/publish-community`
- `POST /api/image/history/:id/publish-marketplace`

Admin/statistics:

- `GET /api/image/admin/statistics`

## Supported Model Families

The engine is prepared for FLUX Dev, FLUX Pro, FLUX Kontext, GPT Image, Stable Diffusion XL, Stable Diffusion 3, Stable Diffusion Turbo, Juggernaut, RealVisXL, DreamShaper, Pony Diffusion, ComfyUI Workflows, Automatic1111 and future models. Actual provider/model availability comes dynamically from the AI Model Hub.

## Parameters

Supported parameters include prompt, negative prompt, width, height, aspect ratio, seed, CFG scale, steps, sampler, scheduler, batch size, guidance, creativity, quality, style and safety level.

## Built-in Styles

Photorealistic, Anime, Cinematic, Fantasy, Illustration, 3D Render, Oil Painting, Watercolor, Sketch, Comic, Pixel Art, Cyberpunk, Minimalist, Logo, Fashion, Architecture, Product Photography, Food Photography, Portrait and Landscape.

## Credits Flow

The image API submits a Job Engine job with computed credit cost. Mission 24 credit services reserve credits when the job is created, charge on completion and refund on failure/cancellation through the existing Job Engine flow.

## Storage Flow

Job completion uses Mission 32 media storage through `createMediaFileRecord`. Thumbnails are generated through the storage system fallback thumbnail hook. Signed downloads remain served by `/api/media/files/:id/download-url`.

## Security

The engine includes prompt moderation, AI rate limiting, input validation, ownership-scoped history reads, audit/security logs, signed media downloads through the media API and publishing feature flags.

## Frontend Pages

- `/image`
- `/image/create`
- `/image/editor`
- `/image/history`
- `/image/styles`
- `/image/models`

Admin:

- `/admin/image`
- `/admin/image/jobs`
- `/admin/image/providers`
- `/admin/image/models`
- `/admin/image/statistics`

## Known Limitations

Community publishing records media visibility and image history metadata, but a full community post model is not active in the current Prisma schema. Actual image bytes are stored when Job Engine workers complete provider execution and return output URLs. Advanced editor operations are implemented as UI controls and routed job parameters; pixel-level browser canvas mutation is prepared but not a full design-tool implementation yet.
