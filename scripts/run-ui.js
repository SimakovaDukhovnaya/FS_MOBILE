#!/usr/bin/env node
import dotenv from 'dotenv';
import { spawn, spawnSync } from 'child_process';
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

function adbDevicesOutput() {
  const result = spawnSync('adb', ['devices'], {
    cwd: rootDir,
    encoding: 'utf8',
    env: process.env,
    shell,
  });
  return result.stdout || '';
}

function getRunningEmulatorId() {
  const line = adbDevicesOutput()
    .split('\n')
    .find((entry) => /^emulator-\S+\s+device/.test(entry.trim()));
  return line?.split(/\s+/)[0] || '';
}

async function waitForBootCompleted(timeoutMs = 180000) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const result = spawnSync('adb', ['shell', 'getprop', 'sys.boot_completed'], {
      cwd: rootDir,
      encoding: 'utf8',
      env: process.env,
      shell,
    });

    if ((result.stdout || '').trim() === '1') {
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  throw new Error('Эмулятор не загрузился за 3 минуты');
}

async function ensureEmulatorRunning() {
  const runningId = getRunningEmulatorId();
  if (runningId) {
    console.log(`Эмулятор уже запущен: ${runningId}`);
    run('adb', ['wait-for-device']);
    return runningId;
  }

  const avdName = process.env.AVD_NAME || 'mobile_ui';
  console.log(`Запускаем эмулятор ${avdName}...`);

  const emulator = spawn('emulator', ['-avd', avdName, '-no-snapshot-load'], {
    cwd: rootDir,
    env: process.env,
    shell,
    detached: true,
    stdio: 'ignore',
  });
  emulator.unref();

  run('adb', ['wait-for-device']);
  await waitForBootCompleted();

  const emulatorId = getRunningEmulatorId();
  if (!emulatorId) {
    throw new Error('Эмулятор запущен, но adb не видит устройство');
  }

  console.log(`Эмулятор готов: ${emulatorId}`);
  return emulatorId;
}

console.log(`==> UI-режим: SLOW_MO=${process.env.SLOW_MO}ms, ACTION_PAUSE=${process.env.ACTION_PAUSE}ms`);
console.log('==> Смотрите окно эмулятора — там видны все действия теста');
console.log('');

try {
  const deviceId = await ensureEmulatorRunning();
  process.env.ANDROID_DEVICE_NAME = deviceId;
  process.env.ANDROID_PLATFORM_VERSION = process.env.ANDROID_PLATFORM_VERSION || '13.0';

  verifyTargetDeviceForRun();

  console.log(`==> Устройство: ${deviceId}`);
  console.log(`==> Запуск теста: ${spec}`);
  console.log('');

  const result = run('npx', ['wdio', 'run', 'config/wdio.conf.js', '--spec', spec]);
  process.exit(result.status ?? 1);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
