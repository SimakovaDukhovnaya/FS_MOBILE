#!/usr/bin/env node
import dotenv from 'dotenv';
import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { applyAndroidEnv } from '../helpers/android-env.js';
import { verifyTargetDeviceForRun } from '../helpers/android-device.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(rootDir, '.env') });
dotenv.config({ path: path.join(rootDir, '.env.local'), override: true });
applyAndroidEnv();

const specs = process.argv.slice(2).map((spec) => {
  const normalized = spec.replace(/\\/g, '/');
  return normalized.startsWith('./') ? normalized : `./${normalized}`;
});

if (specs.length === 0) {
  console.error('Usage: node scripts/run-wdio.js <spec> [...spec]');
  process.exit(1);
}

try {
  await verifyTargetDeviceForRun();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

const wdioArgs = [
  'wdio',
  'run',
  'config/wdio.conf.js',
  ...specs.flatMap((spec) => ['--spec', spec]),
];

const result = spawnSync('npx', wdioArgs, {
  cwd: rootDir,
  stdio: 'inherit',
  env: process.env,
  shell: process.platform === 'win32',
});

process.exit(result.status ?? 1);
