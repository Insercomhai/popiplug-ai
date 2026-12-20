import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import {
  assertNativeProcessable,
  cleanupNativeTempFiles,
  nativeMediaConfig,
  normalizeFfprobeMetadata,
  parsePdfInfoOutput,
  parsePdfPageCount,
  runNativeCommand
} from '../src/services/native-media-extraction.service.js';
import { tempDir } from '../src/services/storage.service.js';

test('normalizes ffprobe video and audio metadata', () => {
  const metadata = normalizeFfprobeMetadata({
    streams: [
      { codec_type: 'video', codec_name: 'h264', width: 1920, height: 1080, avg_frame_rate: '30000/1001', bit_rate: '5000000', pix_fmt: 'yuv420p' },
      { codec_type: 'audio', codec_name: 'aac', sample_rate: '48000', channels: 2, bit_rate: '128000' }
    ],
    format: { duration: '12.5', bit_rate: '5128000', size: '8000000', format_name: 'mov,mp4,m4a,3gp,3g2,mj2' }
  });

  assert.equal(metadata.durationSec, 12.5);
  assert.equal(metadata.video.codec, 'h264');
  assert.equal(metadata.video.width, 1920);
  assert.equal(Math.round(metadata.video.fps), 30);
  assert.equal(metadata.audio.codec, 'aac');
  assert.equal(metadata.audio.sampleRate, 48000);
});

test('parses PDF metadata output and local-safe page markers', () => {
  assert.deepEqual(parsePdfInfoOutput('Title: Sample\nAuthor: PopiPlug\nPages: 3\n'), { pageCount: 3, title: 'Sample', author: 'PopiPlug' });
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj <</Type /Page>> endobj\n2 0 obj <</Type /Page>> endobj\n3 0 obj <</Type /Pages>> endobj');
  assert.equal(parsePdfPageCount(pdf), 2);
});

test('rejects unsupported native media MIME types before extraction', () => {
  assert.throws(() => assertNativeProcessable({ ownerId: 'user_1', originalName: 'notes.txt', mimeType: 'text/plain', sizeBytes: 10 }, new Set(['video/mp4'])), /Unsupported native extraction MIME type/);
});

test('honors native command timeout protection', async () => {
  await assert.rejects(
    () => runNativeCommand(process.execPath, ['-e', 'setTimeout(() => {}, 1000)'], { timeoutMs: 25 }),
    (error) => error.code === 'native_media_timeout' || error.code === 'native_media_command_failed'
  );
});

test('cleans old native media temporary files', async () => {
  await fs.mkdir(tempDir, { recursive: true });
  const target = path.join(tempDir, 'native-media-old.tmp');
  await fs.writeFile(target, 'stale');
  const old = new Date(Date.now() - 2 * 60 * 60 * 1000);
  await fs.utimes(target, old, old);
  const result = await cleanupNativeTempFiles(60 * 60 * 1000);
  assert.ok(result.removed >= 1);
  await assert.rejects(() => fs.stat(target));
});

test('exposes Mission 39 native extraction defaults', () => {
  const config = nativeMediaConfig();
  assert.ok(config.ffmpegPath);
  assert.ok(config.ffprobePath);
  assert.equal(typeof config.videoPreviewSeconds, 'number');
  assert.equal(typeof config.waveformWidth, 'number');
});
