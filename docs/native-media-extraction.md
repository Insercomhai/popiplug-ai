# Native Media Extraction Workers

Mission 39 extends the Mission 37/38 media processing pipeline with real extraction backed by FFmpeg, FFprobe, and a PDF renderer. It does not create a separate media system. Native outputs are written through the existing storage helpers and recorded as media transforms, thumbnails, and metadata.

## Architecture

Media still enters the same `MediaProcessingJob` queue. The media processor routes video, audio, and PDF files to the preview router, and the preview router delegates to native extraction services:

- `FfprobeService` extracts duration, bitrate, codec, FPS, sample rate, and stream metadata.
- `FfmpegService` runs bounded FFmpeg commands with timeout protection.
- `VideoFrameExtractor` creates poster frames and preview frames.
- `VideoClipGenerator` creates short video preview clips.
- `AudioMetadataExtractor` extracts audio metadata via FFprobe.
- `AudioWaveformGenerator` creates waveform images and short audio previews.
- `PdfRendererService` renders PDF pages through `pdftoppm`, `mutool`, or a compatible renderer command.
- `DocumentPreviewExtractor` stores PDF page previews through the media storage system.

Named worker entrypoints (`video-extraction-worker.js`, `audio-extraction-worker.js`, and `pdf-rendering-worker.js`) reuse the existing media processing queue. `native-media-cleanup-worker.js` removes stale native temporary files.

## Environment Variables

```env
FFMPEG_PATH=ffmpeg
FFPROBE_PATH=ffprobe
PDF_RENDERER_PATH=/usr/bin/pdftoppm
MEDIA_VIDEO_PREVIEW_SECONDS=5
MEDIA_VIDEO_THUMBNAIL_TIMESTAMP=1
MEDIA_AUDIO_PREVIEW_SECONDS=10
MEDIA_WAVEFORM_WIDTH=960
MEDIA_WAVEFORM_HEIGHT=140
MEDIA_PDF_MAX_PAGES=5
MEDIA_EXTRACTION_TIMEOUT_SECONDS=90
```

`PDF_RENDERER_PATH` supports `pdftoppm`, `mutool`, or a compatible command accepting `input output page` arguments. Private media remains private; generated previews are stored as transforms and exposed only through existing signed/storage access rules.

## Supported Formats

Initial native support includes MP4/WebM video, MP3/WAV/OGG audio, and PDF documents. The upload validator still enforces safe MIME and extension checks before native tools run.

## Security Rules

Native extraction enforces owner presence, MIME allowlists, extension validation, processing size limits, safe media-root path resolution, command timeout protection, and safe temporary file cleanup. All command failures are surfaced to the processing job so retries and failure logs remain in the existing pipeline.

## Troubleshooting

- `native_tool_missing`: confirm `FFMPEG_PATH`, `FFPROBE_PATH`, or `PDF_RENDERER_PATH` points to an installed executable.
- `native_media_timeout`: increase `MEDIA_EXTRACTION_TIMEOUT_SECONDS` or reduce input size/duration limits.
- Empty PDF previews: use `pdftoppm` or `mutool`; generic renderers must accept `input output page` arguments.
- Unsupported media errors: verify MIME type, file extension, and `MEDIA_MAX_PROCESSING_MB`.
