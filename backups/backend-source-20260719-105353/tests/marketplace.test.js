import assert from 'node:assert/strict';
import test from 'node:test';
import { slugify, validateAssetFiles, marketplaceConfig } from '../src/services/marketplace.service.js';

test('slugifies marketplace item titles', () => {
  assert.equal(slugify('Meu Prompt Cinemático!'), 'meu-prompt-cinematico');
});

test('validates marketplace asset files', () => {
  const files = validateAssetFiles([{ fileName: 'pack.json', mimeType: 'application/json', sizeBytes: 1024 }]);
  assert.equal(files[0].mimeType, 'application/json');
  assert.throws(() => validateAssetFiles([{ fileName: 'bad.exe', mimeType: 'application/x-msdownload', sizeBytes: 1024 }]), /Tipo de arquivo/);
});

test('reads marketplace environment config', () => {
  process.env.MARKETPLACE_COMMISSION_PERCENT = '25';
  assert.equal(marketplaceConfig().commissionPercent, 25);
});