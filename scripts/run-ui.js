#!/usr/bin/env node
import dotenv from 'dotenv';
import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { applyAndroidEnv } from '../helpers/android-env.js';
import { verifyTargetDeviceForRun } from '../helpers/android-device.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const shell = process.platform === 'win32';

dotenv.config({ path: path.join(rootDir, '.env') });
dotenv.config({ path: path.join(rootDir, '.env.local'), override: true });
applyAndroidEnv();

process.env.UI_MODE = 'true';
process.env.SLOW_MO = process.env.SLOW_MO || '1500';
process.env.ACTION_PAUSE = process.env.ACTION_PAUSE || '800';

if (!process.env.DEVICE_TARGET) {
  process.env.DEVICE_TARGET = 'emulator';
}

const specArg = process.argv[2] || 'tests/search/search-results-guest.spec.js';
const normalized = specArg.replace(/\\/g, '/');
const spec = normalized.startsWith('./') ? normalized : `./${normalized}`;

function run(command, args, options = {}) {
  return spawnSync(command, args, {
    cwd: rootDir,
    stdio: 'inherit',
    env: process.env,
    shell,
    ...options,
  });
}

console.log(`==> UI-режим: SLOW_MO=${process.env.SLOW_MO}ms, ACTION_PAUSE=${process.env.ACTION_PAUSE}ms`);
console.log('==> Смотрите окно эмулятора — там видны все действия теста');
console.log('');

try {
  const device = await verifyTargetDeviceForRun();

  console.log(`==> Устройство: ${device.udid}`);
  console.log(`==> Запуск теста: ${spec}`);
  console.log('');

  const result = run('npx', ['wdio', 'run', 'config/wdio.conf.js', '--spec', spec]);
  process.exit(result.status ?? 1);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
