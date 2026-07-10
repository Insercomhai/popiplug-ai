# Production Worker Deployment

Mission 40 wires native media extraction into production worker deployment. Workers use the existing job/media queues and storage paths; no separate media pipeline is introduced.

## Worker Services

Docker Compose defines these backend-image worker services:

- `media-worker` with `WORKER_TYPE=media`
- `image-worker` with `WORKER_TYPE=image`
- `video-worker` with `WORKER_TYPE=video`
- `audio-worker` with `WORKER_TYPE=audio`
- `document-worker` with `WORKER_TYPE=document`

Each service uses `restart: unless-stopped`, depends on healthy PostgreSQL and Redis services, mounts `./storage:/app/storage`, and runs `node src/workers/production-worker.js`.

## Native Binaries

The backend Docker image installs:

- FFmpeg and FFprobe through Alpine `ffmpeg`
- PDF rendering tools through Alpine `poppler-utils`, including `pdftoppm`

Configure paths with:

```env
FFMPEG_PATH=ffmpeg
FFPROBE_PATH=ffprobe
PDF_RENDERER_PATH=pdftoppm
```

The PDF renderer is optional for the worker health check. Missing FFmpeg or FFprobe is treated as a failed health check.

## Health Checks

`node src/workers/worker-healthcheck.js` verifies:

- FFmpeg availability
- FFprobe availability
- PDF renderer availability, optional
- Redis queue connectivity
- PostgreSQL connectivity
- Storage temp path writability
- Worker heartbeat data for admin APIs

Admin endpoints:

- `GET /api/admin/workers`
- `GET /api/media/admin/health`

Admin pages:

- `/admin/workers`
- `/admin/media/processing`
- `/admin/media/health`

## Production Commands

```bash
docker compose up -d --build --force-recreate media-worker
docker compose logs -f media-worker
docker compose ps
```

Use the same pattern for `image-worker`, `video-worker`, `audio-worker`, and `document-worker`.

## Troubleshooting

- Health check fails on FFmpeg or FFprobe: rebuild the backend image and confirm Alpine package installation completed.
- Health check fails on PostgreSQL: confirm `DATABASE_URL` and `popiplug-db` health.
- Health check fails on Redis: confirm `REDIS_URL=redis://redis:6379` inside worker services.
- Storage check fails: confirm `./storage` exists, is mounted, and is writable by the container user.
- PDF previews fail: set `PDF_RENDERER_PATH=pdftoppm` or another compatible renderer.

## Production Checklist

1. Set worker environment variables in `.env`.
2. Rebuild worker images.
3. Start each worker type needed by the deployment.
4. Confirm `docker compose ps` reports healthy workers.
5. Open `/admin/workers` and `/admin/media/health` to confirm heartbeat and native binary status.
