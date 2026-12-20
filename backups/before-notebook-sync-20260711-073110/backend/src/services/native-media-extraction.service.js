import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { prisma } from '../db/prisma.js';
import { ensureStorage, mediaDir, putLocalFile, storageKeyFor, tempDir, validateUpload } from './storage.service.js';

const execFileAsync = promisify(execFile);

const VIDEO_MIME_TYPES = new Set(['video/mp4', 'video/webm']);
const AUDIO_MIME_TYPES = new Set(['audio/mpeg', 'audio/wav', 'audio/ogg']);
const PDF_MIME_TYPES = new Set(['application/pdf']);

export function nativeMediaConfig() {
  return {
    ffmpegPath: process.env.FFMPEG_PATH || 'ffmpeg',
    ffprobePath: process.env.FFPROBE_PATH || 'ffprobe',
    pdfRendererPath: process.env.PDF_RENDERER_PATH || '',
    videoPreviewSeconds: Number(process.env.MEDIA_VIDEO_PREVIEW_SECONDS || 5),
    videoThumbnailTimestamp: Number(process.env.MEDIA_VIDEO_THUMBNAIL_TIMESTAMP || 1),
    audioPreviewSeconds: Number(process.env.MEDIA_AUDIO_PREVIEW_SECONDS || 10),
    waveformWidth: Number(process.env.MEDIA_WAVEFORM_WIDTH || 960),
    waveformHeight: Number(process.env.MEDIA_WAVEFORM_HEIGHT || 140),
    pdfMaxPages: Number(process.env.MEDIA_PDF_MAX_PAGES || 5),
    timeoutMs: Number(process.env.MEDIA_EXTRACTION_TIMEOUT_SECONDS || process.env.MEDIA_PROCESSING_TIMEOUT_SECONDS || 90) * 1000,
    maxBytes: Number(process.env.MEDIA_MAX_PROCESSING_MB || process.env.MEDIA_MAX_UPLOAD_MB || 250) * 1024 * 1024
  };
}

export function assertNativeProcessable(file, allowedMimeTypes) {
  if (!file?.ownerId) throw Object.assign(new Error('Media file must have an owner.'), { statusCode: 400, code: 'media_owner_required' });
  const mimeType = String(file.mimeType || '').toLowerCase();
  if (!allowedMimeTypes.has(mimeType)) throw Object.assign(new Error(`Unsupported native extraction MIME type: ${mimeType}`), { statusCode: 400, code: 'unsupported_native_media_type' });
  validateUpload({ originalName: file.originalName || file.fileName || file.storageKey, mimeType: file.mimeType, sizeBytes: file.sizeBytes });
  if (Number(file.sizeBytes || 0) > nativeMediaConfig().maxBytes) throw Object.assign(new Error('File exceeds native extraction size limit.'), { statusCode: 400, code: 'native_media_too_large' });
  return true;
}

export function resolveMediaPath(file) {
  const target = path.resolve(mediaDir, String(file.storageKey || ''));
  const root = path.resolve(mediaDir);
  if (!target.startsWith(root)) throw Object.assign(new Error('Invalid media storage key.'), { statusCode: 400, code: 'path_traversal_blocked' });
  return target;
}

export async function runNativeCommand(command, args, { timeoutMs = nativeMediaConfig().timeoutMs } = {}) {
  try {
    return await execFileAsync(command, args, { timeout: timeoutMs, windowsHide: true, maxBuffer: 20 * 1024 * 1024 });
  } catch (error) {
    const code = error.killed ? 'native_media_timeout' : error.code === 'ENOENT' ? 'native_tool_missing' : 'native_media_command_failed';
    throw Object.assign(new Error(error.stderr || error.message || 'Native media command failed.'), { code, statusCode: code === 'native_tool_missing' ? 503 : 500, command, args });
  }
}

async function safeTempPath(extension) {
  await ensureStorage();
  await fs.mkdir(tempDir, { recursive: true });
  const clean = String(extension || '').startsWith('.') ? extension : `.${extension || 'bin'}`;
  return path.join(tempDir, `native-media-${crypto.randomUUID()}${clean}`);
}

export async function storeNativeOutput({ file, sourcePath, kind = 'preview', fileName, mimeType, transformType, width = null, height = null, parameters = {}, metadata = {}, thumbnailKind = null }) {
  const storageKey = storageKeyFor({ ownerId: file.ownerId, kind, fileName });
  const finalPath = await putLocalFile({ sourcePath, storageKey });
  const stat = await fs.stat(finalPath);
  const normalizedKey = storageKey.replaceAll('\\', '/');
  const transform = await prisma.mediaTransform?.create({ data: { fileId: file.id, ownerId: file.ownerId, type: transformType, status: 'completed', sourceKey: file.storageKey, storageKey: normalizedKey, mimeType, width, height, sizeBytes: stat.size, parameters, metadata, completedAt: new Date() } });
  if (thumbnailKind) {
    const existing = await prisma.mediaThumbnail?.findFirst({ where: { fileId: file.id, kind: thumbnailKind } }).catch(() => null);
    const data = { storageKey: normalizedKey, url: null, width, height, status: 'ready' };
    if (existing) await prisma.mediaThumbnail.update({ where: { id: existing.id }, data }).catch(() => null);
    else await prisma.mediaThumbnail?.create({ data: { fileId: file.id, kind: thumbnailKind, ...data } }).catch(() => null);
  }
  return transform;
}

export function normalizeFfprobeMetadata(raw = {}) {
  const streams = Array.isArray(raw.streams) ? raw.streams : [];
  const video = streams.find((stream) => stream.codec_type === 'video') || {};
  const audio = streams.find((stream) => stream.codec_type === 'audio') || {};
  const format = raw.format || {};
  const fpsParts = String(video.avg_frame_rate || video.r_frame_rate || '').split('/').map(Number);
  const fps = fpsParts.length === 2 && fpsParts[1] ? fpsParts[0] / fpsParts[1] : null;
  return {
    durationSec: Number(format.duration || video.duration || audio.duration || 0) || null,
    bitrate: Number(format.bit_rate || video.bit_rate || audio.bit_rate || 0) || null,
    format: format.format_name || null,
    sizeBytes: Number(format.size || 0) || null,
    video: video.codec_type ? { codec: video.codec_name || null, width: video.width || null, height: video.height || null, fps, bitrate: Number(video.bit_rate || 0) || null, pixelFormat: video.pix_fmt || null } : null,
    audio: audio.codec_type ? { codec: audio.codec_name || null, sampleRate: Number(audio.sample_rate || 0) || null, channels: audio.channels || null, bitrate: Number(audio.bit_rate || 0) || null } : null
  };
}

export async function probeMedia(file) {
  const inputPath = resolveMediaPath(file);
  const { stdout } = await runNativeCommand(nativeMediaConfig().ffprobePath, ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', inputPath]);
  return normalizeFfprobeMetadata(JSON.parse(stdout || '{}'));
}

export async function extractVideoAssets(file, { force = false } = {}) {
  assertNativeProcessable(file, VIDEO_MIME_TYPES);
  const config = nativeMediaConfig();
  const inputPath = resolveMediaPath(file);
  const metadata = await probeMedia(file);
  const width = metadata.video?.width || file.width || null;
  const height = metadata.video?.height || file.height || null;
  await prisma.mediaMetadata?.upsert({ where: { fileId_key: { fileId: file.id, key: 'video' } }, update: { value: { ...metadata, native: true, extractedAt: new Date().toISOString() } }, create: { fileId: file.id, key: 'video', value: { ...metadata, native: true, extractedAt: new Date().toISOString() } } }).catch(() => null);
  await prisma.mediaFile.update({ where: { id: file.id }, data: { width, height, durationSec: metadata.durationSec, metadata: { ...(file.metadata || {}), nativeVideo: metadata } } }).catch(() => null);

  const posterPath = await safeTempPath('.jpg');
  await runNativeCommand(config.ffmpegPath, ['-y', '-ss', String(config.videoThumbnailTimestamp), '-i', inputPath, '-frames:v', '1', '-q:v', '2', '-update', '1', posterPath]);
  const poster = await storeNativeOutput({ file, sourcePath: posterPath, fileName: `${file.id}-poster.jpg`, mimeType: 'image/jpeg', transformType: 'video_poster', width, height, parameters: { timestamp: config.videoThumbnailTimestamp }, metadata, thumbnailKind: 'poster' });

  const frames = [];
  const duration = Number(metadata.durationSec || 0);
  const timestamps = duration > 0 ? [0.1, 0.5, 0.9].map((ratio) => Math.max(0, Math.min(duration - 0.1, duration * ratio))) : [config.videoThumbnailTimestamp];
  for (const [index, timestamp] of timestamps.entries()) {
    const framePath = await safeTempPath('.jpg');
    await runNativeCommand(config.ffmpegPath, ['-y', '-ss', String(timestamp), '-i', inputPath, '-frames:v', '1', '-q:v', '3', '-update', '1', framePath]);
    frames.push(await storeNativeOutput({ file, sourcePath: framePath, fileName: `${file.id}-frame-${index + 1}.jpg`, mimeType: 'image/jpeg', transformType: 'video_preview_frame', width, height, parameters: { timestamp }, metadata }));
  }

  const clipPath = await safeTempPath(file.mimeType === 'video/webm' ? '.webm' : '.mp4');
  const clipArgs = file.mimeType === 'video/webm'
    ? ['-y', '-i', inputPath, '-t', String(config.videoPreviewSeconds), '-vf', 'scale=640:-2', '-an', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '35', clipPath]
    : ['-y', '-i', inputPath, '-t', String(config.videoPreviewSeconds), '-vf', 'scale=640:-2', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-movflags', '+faststart', clipPath];
  await runNativeCommand(config.ffmpegPath, clipArgs);
  const previewClip = await storeNativeOutput({ file, sourcePath: clipPath, fileName: `${file.id}-preview${path.extname(clipPath)}`, mimeType: file.mimeType === 'video/webm' ? 'video/webm' : 'video/mp4', transformType: 'video_preview_clip', parameters: { seconds: config.videoPreviewSeconds }, metadata });
  return { metadata, poster, frames, previewClip };
}

export async function extractAudioAssets(file, { force = false } = {}) {
  assertNativeProcessable(file, AUDIO_MIME_TYPES);
  const config = nativeMediaConfig();
  const inputPath = resolveMediaPath(file);
  const metadata = await probeMedia(file);
  await prisma.mediaMetadata?.upsert({ where: { fileId_key: { fileId: file.id, key: 'audio' } }, update: { value: { ...metadata, native: true, extractedAt: new Date().toISOString() } }, create: { fileId: file.id, key: 'audio', value: { ...metadata, native: true, extractedAt: new Date().toISOString() } } }).catch(() => null);
  await prisma.mediaFile.update({ where: { id: file.id }, data: { durationSec: metadata.durationSec, metadata: { ...(file.metadata || {}), nativeAudio: metadata } } }).catch(() => null);

  const waveformPath = await safeTempPath('.png');
  await runNativeCommand(config.ffmpegPath, ['-y', '-i', inputPath, '-filter_complex', `aformat=channel_layouts=mono,showwavespic=s=${config.waveformWidth}x${config.waveformHeight}:colors=0x2563eb`, '-frames:v', '1', waveformPath]);
  const waveform = await storeNativeOutput({ file, sourcePath: waveformPath, fileName: `${file.id}-waveform.png`, mimeType: 'image/png', transformType: 'audio_waveform', width: config.waveformWidth, height: config.waveformHeight, parameters: { width: config.waveformWidth, height: config.waveformHeight }, metadata });

  const previewPath = await safeTempPath('.mp3');
  await runNativeCommand(config.ffmpegPath, ['-y', '-i', inputPath, '-t', String(config.audioPreviewSeconds), '-vn', '-codec:a', 'libmp3lame', '-b:a', '128k', previewPath]);
  const preview = await storeNativeOutput({ file, sourcePath: previewPath, fileName: `${file.id}-audio-preview.mp3`, mimeType: 'audio/mpeg', transformType: 'audio_preview_clip', parameters: { seconds: config.audioPreviewSeconds }, metadata });
  return { metadata, waveform, preview };
}

export function parsePdfInfoOutput(output = '') {
  const pageMatch = String(output).match(/^Pages:\s*(\d+)/mi);
  const titleMatch = String(output).match(/^Title:\s*(.+)$/mi);
  const authorMatch = String(output).match(/^Author:\s*(.+)$/mi);
  return { pageCount: pageMatch ? Number(pageMatch[1]) : null, title: titleMatch?.[1]?.trim() || null, author: authorMatch?.[1]?.trim() || null };
}

export function parsePdfPageCount(buffer) {
  const text = Buffer.isBuffer(buffer) ? buffer.toString('latin1') : String(buffer || '');
  const matches = text.match(/\/Type\s*\/Page\b/g) || [];
  return Math.max(0, matches.length);
}

async function renderWithPdfRenderer({ rendererName, rendererPath, inputPath, outputPath, page = 1 }) {
  if (rendererName.includes('pdftoppm')) {
    const prefix = outputPath.replace(/\.png$/i, '');
    await runNativeCommand(rendererPath, ['-png', '-f', String(page), '-l', String(page), '-singlefile', inputPath, prefix]);
    return `${prefix}.png`;
  }
  if (rendererName.includes('mutool')) {
    await runNativeCommand(rendererPath, ['draw', '-o', outputPath, '-F', 'png', '-r', '144', inputPath, String(page)]);
    return outputPath;
  }
  await runNativeCommand(rendererPath, [inputPath, outputPath, String(page)]);
  return outputPath;
}

export async function renderPdfAssets(file, { force = false } = {}) {
  assertNativeProcessable(file, PDF_MIME_TYPES);
  const config = nativeMediaConfig();
  if (!config.pdfRendererPath) throw Object.assign(new Error('PDF_RENDERER_PATH is required for native PDF rendering.'), { code: 'native_tool_missing', statusCode: 503 });
  const inputPath = resolveMediaPath(file);
  const pdfBuffer = await fs.readFile(inputPath);
  const metadata = {
    pageCount: parsePdfPageCount(pdfBuffer) || file.metadata?.pageCount || null,
    title: file.metadata?.title || null,
    author: file.metadata?.author || null,
    renderer: path.basename(config.pdfRendererPath),
    safePreview: true
  };
  const rendererName = path.basename(config.pdfRendererPath).toLowerCase();
  const maxPages = Math.max(1, Number(config.pdfMaxPages || 1));
  const pageLimit = metadata.pageCount ? Math.min(metadata.pageCount, maxPages) : 1;
  const rendered = [];

  for (let page = 1; page <= pageLimit; page += 1) {
    const outPath = await safeTempPath('.png');
    const renderedPath = await renderWithPdfRenderer({ rendererName, rendererPath: config.pdfRendererPath, inputPath, outputPath: outPath, page });
    rendered.push(await storeNativeOutput({ file, sourcePath: renderedPath, fileName: `${file.id}-document-page-${page}.png`, mimeType: 'image/png', transformType: 'document_preview', parameters: { page }, metadata, thumbnailKind: page === 1 ? 'document' : null }));
  }

  await prisma.mediaMetadata?.upsert({ where: { fileId_key: { fileId: file.id, key: 'document' } }, update: { value: { ...metadata, native: true, extractedAt: new Date().toISOString() } }, create: { fileId: file.id, key: 'document', value: { ...metadata, native: true, extractedAt: new Date().toISOString() } } }).catch(() => null);
  return { metadata, previews: rendered };
}
export async function cleanupNativeTempFiles(ageMs = 60 * 60 * 1000) {
  await fs.mkdir(tempDir, { recursive: true });
  const entries = await fs.readdir(tempDir, { withFileTypes: true }).catch(() => []);
  const cutoff = Date.now() - ageMs;
  let removed = 0;
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.startsWith('native-media-')) continue;
    const target = path.join(tempDir, entry.name);
    const stat = await fs.stat(target).catch(() => null);
    if (stat && stat.mtimeMs < cutoff) { await fs.unlink(target).catch(() => null); removed += 1; }
  }
  return { removed };
}

export const FfmpegService = { run: runNativeCommand, config: nativeMediaConfig };
export const FfprobeService = { probeMedia, normalizeFfprobeMetadata };
export const VideoFrameExtractor = { extractVideoAssets };
export const VideoClipGenerator = { extractVideoAssets };
export const AudioMetadataExtractor = { extractAudioAssets };
export const AudioWaveformGenerator = { extractAudioAssets };
export const PdfRendererService = { renderPdfAssets, parsePdfInfoOutput };
export const DocumentPreviewExtractor = { renderPdfAssets };

