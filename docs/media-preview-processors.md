# Video, Audio, Avatar And Document Preview Processors

Mission 38 extends the Mission 37 media processing pipeline. It does not create a separate media system. All generated previews are stored as `MediaTransform`, `MediaThumbnail`, and `MediaMetadata` records attached to the original `MediaFile`.

## Routing

`MediaPreviewRouter` selects a processor from the media MIME type and kind:

- `video/mp4`, `video/webm` -> `VideoPreviewProcessor`
- `audio/mpeg`, `audio/wav`, `audio/ogg` -> `AudioWaveformProcessor`
- `application/pdf` -> `DocumentPreviewProcessor`
- avatar media kinds -> `AvatarPreviewProcessor`

The existing `processMediaFile` queue path now sends non-image and avatar files through the preview router. Image files continue to use the Mission 37 thumbnail/optimization path.

## Video Preview Flow

The video processor records format, duration, resolution and size metadata when available. It creates:

- `video_poster` transform as a safe internal SVG poster
- `poster` media thumbnail record
- `video_preview_clip` transform as a JSON manifest placeholder

Native frame extraction and clip transcoding are intentionally isolated behind this processor so ffmpeg support can be added without changing API or database contracts.

## Audio Waveform Flow

The audio processor records duration, bitrate, sample rate, format and size metadata when available. It creates:

- deterministic waveform samples from the stored file bytes
- `audio_waveform` transform as a safe internal SVG waveform preview

## Avatar Preview Flow

The avatar processor supports generated avatars, talking avatars, profile previews and avatar metadata. It creates:

- `avatar_preview` transform
- `avatar` thumbnail record
- `avatar` metadata record

## Document Preview Flow

The document processor currently supports PDF. It safely reads the stored PDF bytes, estimates page count from PDF page objects, and creates:

- `document_preview` transform as an internal first-page style SVG preview
- `document` thumbnail record
- `document` metadata with page count and safe preview marker

## API

User endpoints:

- `POST /api/media/:id/preview`
- `GET /api/media/:id/preview`
- `GET /api/media/:id/waveform`
- `GET /api/media/:id/poster`
- `GET /api/media/:id/document-preview`

Admin endpoints:

- `GET /api/media/admin/video`
- `GET /api/media/admin/audio`
- `GET /api/media/admin/documents`
- `GET /api/media/admin/previews`

Admin pages:

- `/admin/media/video`
- `/admin/media/audio`
- `/admin/media/documents`
- `/admin/media/previews`

## Security Rules

- Every processed file must have an owner.
- All previews are stored under official media storage.
- Private media remains private and is exposed only through existing signed media access flows.
- MIME and extension validation reuse Mission 32 storage validation.
- File size limits reuse Mission 37 processing limits.
- Storage keys are resolved under the media root to prevent path traversal.
- Preview generation writes audit logs and transform records.
- Unsupported file types are rejected and failures are logged through the media processing pipeline.

## Supported Formats

Initial support:

- Video: MP4, WebM
- Audio: MP3, WAV, OGG
- Document: PDF
- Avatar: avatar-kind media records and image-avatar records

Prepared future support:

- Native ffmpeg video frame extraction and clip transcode
- Native audio decoding for precise duration, bitrate and sample rate
- PDF raster first-page rendering
- Rich avatar pose/profile preview generation

## Troubleshooting

Use `/admin/media/previews` to inspect generated preview transforms and `/admin/media/failures` for failed processing jobs. Common failures are ownerless files, unsupported MIME types, oversized media, invalid storage keys, corrupt files or missing native processing tools for future native extraction modes.