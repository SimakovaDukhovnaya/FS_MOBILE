#!/usr/bin/env node
import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { applyAndroidEnv } from '../helpers/android-env.js';
import { verifyTargetDeviceForRun } from '../helpers/android-device.js';
import { loadProjectEnv, rootDir } from '../helpers/load-env.js';
import { getActionPause, getSlowMo, isUiMode } from '../helpers/visual.js';
import { applySuiteRunNameFromSpecs } from '../helpers/testit-run-name.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

loadProjectEnv();
applyAndroidEnv();

const rawArgs = process.argv.slice(2);
const uiFlag = rawArgs.includes('--ui');
const specs = rawArgs
  .filter((arg) => arg !== '--ui')
  .map((spec) => {
    const normalized = spec.replace(/\\/g, '/');
    return normalized.startsWith('./') ? normalized : `./${normalized}`;
  });

if (uiFlag) {
  process.env.UI_MODE = 'true';
  process.env.SLOW_MO = process.env.SLOW_MO || '400';
  process.env.ACTION_PAUSE = process.env.ACTION_PAUSE || '200';
}

if (specs.length === 0) {
  console.error('Usage: node scripts/run-wdio.js [--ui] <spec> [...spec]');
  process.exit(1);
}

applySuiteRunNameFromSpecs(specs);

if (specs.some((spec) => spec.includes('tourist-data')) && !process.env.TEST_TIMEOUT_MS?.trim()) {
  process.env.TEST_TIMEOUT_MS = '3600000';
  console.log('==> tourist-data: TEST_TIMEOUT_MS=3600000 (60 мин)');
}

if (isUiMode()) {
  console.log(
    `==> UI-режим: SLOW_MO=${getSlowMo()}ms, ACTION_PAUSE=${getActionPause()}ms`
  );
  console.log('==> Смотрите экран устройства — там видны все действия теста');
} else {
  console.log('==> UI-режим выключен — [UI] логов не будет (добавьте --ui или UI_MODE=true в .env)');
}
console.log('');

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
