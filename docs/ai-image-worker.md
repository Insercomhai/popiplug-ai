# AI Image Worker Processor

Mission 36 adds the dedicated worker layer that finalizes image jobs after the AI Router and Image Engine return provider outputs. Business code must continue submitting image requests through the Image Engine; provider output handling is centralized here.

## Architecture

Flow:

1. Image Engine creates an asynchronous Job Engine job.
2. Job Engine executes through the AI Router.
3. Completed image jobs call the Image Worker finalizer.
4. The worker validates job ownership and provider output URLs.
5. Provider images are downloaded through safe HTTPS-only ingestion.
6. Files are stored with the Mission 32 media system as generated media.
7. Image generation outputs, metadata, logs, and usage records are written.
8. Credits are confirmed by completion or refunded on failure.
9. The generated asset becomes available to image history, dashboard media, community publishing, and marketplace prompt workflows.

## Database

The worker adds these tables:

- `ImageGenerationOutput`: links each finalized output to a stored `MediaFile`.
- `ImageGenerationMetadata`: stores structured worker/provider metadata by key.
- `ImageWorkerLog`: audit log for finalization, refunds, retries, and processing failures.
- `ImageProcessingFailure`: retryable failure records for invalid output, download failure, storage failure, or job failure.

Existing `ImageGeneration`, `Job`, and `MediaFile` records remain the source of truth for user ownership, job status, and stored media.

## Finalization Flow

`processCompletedImageJob(job, result)` is the canonical worker entry point. It:

- rejects non-image jobs;
- requires a `userId` owner;
- creates or reuses the matching `ImageGeneration` record;
- blocks duplicate finalization unless forced by an admin retry;
- extracts provider output URLs from common response shapes;
- validates HTTPS and blocks localhost/private IP downloads;
- stores outputs via the media system;
- creates `ImageGenerationOutput` and `MediaUsage` records;
- updates image history with generated media metadata;
- emits `image.finalized` through the Job Engine event channel.

Manual finalization is available at `POST /api/image/jobs/:id/finalize` for owned user jobs.

## Storage Integration

Provider outputs are never kept as remote-only URLs. The worker downloads each image into storage temp space, validates MIME type and size, then writes it to the official media storage using `storageKeyFor`, `putLocalFile`, and `createMediaFileRecord`.

Stored files use:

- `kind: generated`
- `visibility: private`
- metadata containing job id, generation id, source URL, checksum, and worker source marker

Thumbnail generation can be attached through the storage thumbnail pipeline as that system evolves; the worker already includes thumbnails in output API responses through `MediaFile.thumbnails`.

## Credit Finalization

Successful finalization records `creditsUsed` from the job cost or consumed credits. Terminal Job Engine failures refund reserved credits before the worker records failure state. If finalization fails after a job was already marked completed and charged, the worker credits the user back with `image_finalization_failed_refund`. Manual refunds remain available through `refundImageJob(job)`.

Refund API:

- `POST /api/image/jobs/:id/refund`

The refund function uses Mission 24 reserved-credit refund primitives and logs the refund in `ImageWorkerLog`.

## Failure And Retry

`processFailedImageJob(job, error)` marks matching image generations as failed and creates an `ImageProcessingFailure` record. Admins can retry a failure with:

- `POST /api/image/admin/failures/:id/retry`

If the original job is already completed, retry re-runs finalization with force enabled. Otherwise it hands the job back to the Job Engine retry path.

## API Reference

User endpoints:

- `GET /api/image/generations/:id`
- `GET /api/image/generations/:id/outputs`
- `POST /api/image/jobs/:id/finalize`
- `POST /api/image/jobs/:id/refund`

Admin endpoints:

- `GET /api/image/admin/workers`
- `GET /api/image/admin/processing`
- `GET /api/image/admin/failures`
- `POST /api/image/admin/failures/:id/retry`

## Admin Troubleshooting

Use `/admin/image/workers` for summary worker health, `/admin/image/processing` for recent worker logs, and `/admin/image/failures` for failed processing records and retries.

Common causes:

- provider returned no image URL;
- provider URL is not HTTPS;
- provider URL resolves to localhost/private network;
- content type is not an allowed image MIME;
- file exceeds storage size limits;
- job has no user owner;
- duplicate finalize attempted without force.

## Security

The worker enforces:

- owner validation on user endpoints;
- admin-only processing/failure dashboards;
- HTTPS-only provider downloads;
- localhost/private-host rejection;
- MIME and file-size validation;
- media-system-only storage;
- audit logs for finalize, failure, refund, and retry activity.

## Limitations

- Image pixel dimension extraction is currently provider metadata based unless the storage layer supplies dimensions.
- Thumbnail creation is represented through the existing media thumbnail relation and should be connected to the storage thumbnail generator when that pipeline exposes a direct service function.
- External provider downloads require network access in production; tests avoid live network calls.