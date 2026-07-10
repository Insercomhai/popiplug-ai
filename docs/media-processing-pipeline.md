# Media Thumbnail And Post-Processing Pipeline

Mission 37 adds the official media processing pipeline for PopiPlug AI. It turns raw uploads and generated images into platform-ready assets with dimensions, metadata, thumbnails, optimized previews, transform records, processing logs, and failure records.

## Architecture

Media stays inside the Mission 32 storage system. Processing uses the stored `MediaFile.storageKey` and writes derived assets back under the official media directory. Private files remain private; thumbnails and transforms are stored as internal media artifacts and are accessed through existing signed media flows.

Primary service:

- `MediaProcessor`: full processing orchestration.
- `ThumbnailService`: configured thumbnail preset generation.
- `ImageMetadataService`: image dimension and metadata extraction.
- `ImageOptimizationService`: optimized preview creation and optional WebP conversion.
- `MediaTransformService`: explicit transform creation.
- `MediaProcessingQueue`: processing job and retry helpers.

## Worker`r`n`r`n`backend/src/workers/media-processing-worker.js` provides a DB-backed worker entrypoint for queued `MediaProcessingJob` records. It reuses existing queued job records, registers heartbeat state through the Job Engine worker registry, and processes files through the same `processMediaFile` service used by uploads and APIs.`r`n`r`n## Pipeline

1. A `MediaFile` is created by upload, generated image output, marketplace asset, community media, or future AI output.
2. Storage triggers `enqueueMediaProcessing` when `MEDIA_PROCESSING_ENABLED=true`.
3. The processor validates owner, MIME, extension, file size, storage key, and local path safety.
4. Image metadata is extracted with Sharp.
5. Thumbnail presets are generated: `tiny`, `small`, `medium`, `large`.
6. An optimized preview transform is created when enabled.
7. `MediaFile` dimensions, metadata, and status are updated.
8. Audit logs and processing jobs are recorded.
9. Failures are recorded for admin retry.

## Thumbnail Presets

Default presets:

- `tiny`: 96px
- `small`: 256px
- `medium`: 512px
- `large`: 1024px

Thumbnails preserve aspect ratio with `fit: inside`. Small images are not upscaled unless `MEDIA_THUMBNAIL_ALLOW_UPSCALE=true` is configured.

## Database

Mission 37 adds:

- `MediaTransform`: optimized previews and explicit transform outputs.
- `MediaProcessingJob`: processing job lifecycle and retry state.
- `MediaProcessingLog`: audit events for every transform and pipeline step.
- `MediaMetadata`: structured extracted metadata by key.
- `MediaProcessingFailure`: retryable failures and admin troubleshooting state.

Existing `MediaThumbnail` is used for thumbnail records.

## API

User endpoints:

- `POST /api/media/:id/process`
- `POST /api/media/:id/thumbnails`
- `GET /api/media/:id/thumbnails`
- `GET /api/media/:id/metadata`
- `POST /api/media/:id/optimize`
- `POST /api/media/:id/transforms`
- `GET /api/media/processing/jobs/:id`
- `POST /api/media/processing/jobs/:id/retry`

Admin endpoints:

- `GET /api/media/admin/processing`
- `GET /api/media/admin/thumbnails`
- `GET /api/media/admin/failures`
- `GET /api/media/admin/transforms`

## Image Worker Integration

The Image Worker creates generated `MediaFile` records through the storage service. The storage service now triggers media processing for those generated files with `source: image_worker`.

Flow:

1. Image Worker stores provider output in media storage.
2. Storage creates the generated media record.
3. Media processing extracts dimensions.
4. Thumbnails and optimized preview are generated.
5. Media record is updated to `processed`.
6. Dashboard, history, community, and marketplace views receive complete media metadata.

## Security Rules

The processor enforces:

- owner required for every processed file;
- image-only processing for initial implementation;
- MIME and extension validation through storage validation rules;
- size limits via `MEDIA_MAX_PROCESSING_MB`;
- storage-key path traversal protection;
- private files remain private;
- safe temp files under storage temp;
- timeout protection via `MEDIA_PROCESSING_TIMEOUT_SECONDS`;
- processing jobs, logs, transforms, and failures for auditability.

## Environment Variables

- `MEDIA_PROCESSING_ENABLED=true`
- `MEDIA_PROCESSING_PROVIDER=sharp`
- `MEDIA_THUMBNAILS_ENABLED=true`
- `MEDIA_THUMBNAIL_SIZES=tiny,small,medium,large`
- `MEDIA_OPTIMIZATION_ENABLED=true`
- `MEDIA_STRIP_EXIF=true`
- `MEDIA_CONVERT_WEBP=false`
- `MEDIA_MAX_PROCESSING_MB=250`
- `MEDIA_PROCESSING_TIMEOUT_SECONDS=60`

Optional:

- `MEDIA_THUMBNAIL_ALLOW_UPSCALE=false`
- `MEDIA_THUMBNAIL_QUALITY=82`
- `MEDIA_OPTIMIZATION_QUALITY=84`
- `MEDIA_MAX_INPUT_PIXELS=268402689`

## Troubleshooting

Use `/admin/media/processing` for job status and logs, `/admin/media/thumbnails` for generated previews, `/admin/media/failures` for retryable errors, and `/admin/storage/transforms` for optimized outputs.

Common failures:

- file has no owner;
- MIME type is not an image;
- extension is not allowed;
- file exceeds processing size limit;
- storage key resolves outside media storage;
- input image is corrupt;
- processing timeout;
- duplicate processing was requested while a job is already queued or running.

## Limitations

- Mission 37 starts with images only. Video thumbnails, audio waveforms, avatar previews, and document previews are represented by the model/service architecture but not implemented yet.
- Generated thumbnails are private internal media artifacts; public thumbnail delivery should continue to use signed media access unless a file is explicitly public.