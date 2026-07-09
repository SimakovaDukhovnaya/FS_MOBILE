import { spawnSync } from 'child_process';
import { ensureEmulatorRunning, shouldUseEmulator } from './android-emulator.js';

/**
 * @typedef {{ udid: string, model?: string, product?: string, transport?: string }} AndroidDevice
 */

const shell = process.platform === 'win32';

/**
 * @param {string[]} args
 * @returns {import('child_process').SpawnSyncReturns<string>}
 */
function runAdb(args) {
  return spawnSync('adb', args, {
    encoding: 'utf8',
    shell,
  });
}

/**
 * @returns {string}
 */
export function getRequestedDeviceId() {
  return (process.env.ANDROID_UDID || process.env.ANDROID_DEVICE_NAME || '').trim();
}

/**
 * @param {string} [value]
 * @returns {boolean}
 */
export function isGenericDeviceName(value = getRequestedDeviceId()) {
  return !value || /^android emulator$/i.test(value);
}

/**
 * @returns {AndroidDevice[]}
 */
export function listConnectedDevices() {
  const result = runAdb(['devices', '-l']);

  if (result.error) {
    throw new Error(
      `adb не найден. Проверьте ANDROID_HOME и PATH (platform-tools).\n${result.error.message}`
    );
  }

  if (result.status !== 0) {
    throw new Error(`adb devices завершился с кодом ${result.status}\n${result.stderr || ''}`);
  }

  const devices = [];

  for (const line of (result.stdout || '').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('List of devices')) {
      continue;
    }

    const [id, state, ...rest] = trimmed.split(/\s+/);
    if (!id || state !== 'device') {
      continue;
    }

    const meta = Object.fromEntries(
      rest
        .map((part) => part.split(':'))
        .filter((pair) => pair.length === 2)
        .map(([key, value]) => [key, value])
    );

    devices.push({
      udid: id,
      model: meta.model,
      product: meta.product,
      transport: meta.transport,
    });
  }

  return devices;
}

/**
 * @param {AndroidDevice[]} devices
 * @returns {AndroidDevice}
 */
function pickDefaultDevice(devices) {
  const physical = devices.filter((device) => !device.udid.startsWith('emulator-'));
  const emulators = devices.filter((device) => device.udid.startsWith('emulator-'));

  if (physical.length === 1) {
    return physical[0];
  }

  if (physical.length > 1) {
    const available = physical.map((device) => formatDeviceLine(device)).join('\n');
    throw new Error(
      'Подключено несколько телефонов. Укажите свой serial в .env:\n' +
        'ANDROID_DEVICE_NAME=R83XB0QFJEM\n' +
        'или ANDROID_UDID=R83XB0QFJEM\n\n' +
        `Доступно:\n${available}\n\n` +
        'Список устройств: npm run device:list'
    );
  }

  if (emulators.length === 1) {
    return emulators[0];
  }

  if (emulators.length > 1) {
    const available = emulators.map((device) => device.udid).join(', ');
    throw new Error(
      `Запущено несколько эмуляторов (${available}).\n` +
        'Оставьте один или укажите ANDROID_DEVICE_NAME=emulator-5554'
    );
  }

  return devices[0];
}

/**
 * @param {AndroidDevice} device
 * @returns {string}
 */
function formatDeviceLine(device) {
  const details = [device.udid, device.model, device.product].filter(Boolean).join(' | ');
  const kind = device.udid.startsWith('emulator-') ? 'эмулятор' : 'телефон';
  return `  - ${details} (${kind})`;
}

/**
 * @param {string} [requestedId]
 * @returns {AndroidDevice}
 */
export function resolveTargetDevice(requestedId = getRequestedDeviceId()) {
  const devices = listConnectedDevices();

  if (devices.length === 0) {
    throw new Error(
      'Нет подключённых Android-устройств.\n' +
        'Подключите телефон по USB (отладка включена) или запустите эмулятор, затем: npm run device:list'
    );
  }

  if (!isGenericDeviceName(requestedId)) {
    const matched = devices.find((device) => device.udid === requestedId);
    if (!matched) {
      const available = devices.map((device) => formatDeviceLine(device)).join('\n');
      throw new Error(
        `Устройство «${requestedId}» не найдено в adb devices.\n\n` +
          `Подключено сейчас:\n${available}\n\n` +
          'Проверьте USB-кабель и serial в .env (у каждого разработчика свой).'
      );
    }

    return matched;
  }

  if (devices.length === 1) {
    return devices[0];
  }

  return pickDefaultDevice(devices);
}

/**
 * @param {string} udid
 * @returns {string}
 */
export function detectPlatformVersion(udid) {
  const result = runAdb(['-s', udid, 'shell', 'getprop', 'ro.build.version.release']);
  const version = (result.stdout || '').trim();

  if (!version) {
    return process.env.ANDROID_PLATFORM_VERSION || '13.0';
  }

  return version.includes('.') ? version : `${version}.0`;
}

/**
 * @param {string} packageName
 * @param {string} [udid]
 * @returns {boolean}
 */
export function isPackageInstalled(packageName, udid) {
  const args = ['shell', 'pm', 'path', packageName];
  if (udid) {
    args.unshift('-s', udid);
  }

  const result = runAdb(args);
  const stdout = (result.stdout || '').trim();

  if (result.status !== 0 || !stdout) {
    return false;
  }

  // pm path → package:/data/app/.../com.tui.fstravel-xxx/base.apk (не package:com.tui.fstravel)
  return stdout.startsWith('package:') && stdout.includes(`/${packageName}`);
}

/**
 * Проверяет adb и целевое устройство до запуска WDIO.
 *
 * @returns {Promise<AndroidDevice>}
 */
export async function verifyTargetDeviceForRun() {
  if (shouldUseEmulator()) {
    const udid = await ensureEmulatorRunning();
    const device = {
      udid,
      model: 'emulator',
      product: process.env.AVD_NAME,
    };
    process.env.ANDROID_DEVICE_NAME = udid;
    process.env.ANDROID_UDID = udid;

    const platformFromEnv = (process.env.ANDROID_PLATFORM_VERSION || '').trim().toLowerCase();
    if (!platformFromEnv || platformFromEnv === 'auto') {
      process.env.ANDROID_PLATFORM_VERSION = detectPlatformVersion(udid);
    }

    console.log(
      `[android] эмулятор: ${process.env.AVD_NAME} → ${udid} | Android ${process.env.ANDROID_PLATFORM_VERSION}`
    );

    const appPackage = process.env.APP_PACKAGE;
    const launchMode = (process.env.APP_LAUNCH || 'apk').toLowerCase();
    if (appPackage && launchMode === 'installed' && !isPackageInstalled(appPackage, udid)) {
      console.warn(
        `[android] ${appPackage} не установлен на эмуляторе — для DEVICE_TARGET=emulator обычно APP_LAUNCH=apk`
      );
    }

    return device;
  }

  const device = resolveTargetDevice();
  process.env.ANDROID_DEVICE_NAME = device.udid;
  process.env.ANDROID_UDID = device.udid;

  const platformFromEnv = (process.env.ANDROID_PLATFORM_VERSION || '').trim().toLowerCase();
  if (!platformFromEnv || platformFromEnv === 'auto') {
    process.env.ANDROID_PLATFORM_VERSION = detectPlatformVersion(device.udid);
  }

  const details = [device.udid, device.model, device.product].filter(Boolean).join(' | ');
  console.log(
    `[android] устройство: ${details} | Android ${process.env.ANDROID_PLATFORM_VERSION}`
  );

  const appPackage = process.env.APP_PACKAGE;
  const launchMode = (process.env.APP_LAUNCH || 'installed').toLowerCase();

  if (appPackage && launchMode === 'installed' && !isPackageInstalled(appPackage, device.udid)) {
    throw new Error(
      `На устройстве ${device.udid} не установлен ${appPackage}.\n` +
        'Установите APK вручную или задайте APP_LAUNCH=apk в .env'
    );
  }

  return device;
}

/**
 * Печатает список устройств для настройки .env.
 */
export function printDeviceList() {
  const devices = listConnectedDevices();

  if (devices.length === 0) {
    console.log('Нет подключённых устройств. Подключите телефон или запустите эмулятор.');
    return;
  }

  console.log('Подключённые устройства (скопируйте serial в .env → ANDROID_DEVICE_NAME):\n');
  for (const device of devices) {
    console.log(formatDeviceLine(device));
  }

  console.log('\nПример .env для вашего ПК:');
  console.log(`ANDROID_DEVICE_NAME=${devices[0].udid}`);
  console.log('ANDROID_PLATFORM_VERSION=auto');
  console.log('APP_LAUNCH=installed');
}
