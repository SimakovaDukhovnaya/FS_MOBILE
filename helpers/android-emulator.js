import { spawn, spawnSync } from 'child_process';

const shell = process.platform === 'win32';

/**
 * @returns {boolean}
 */
export function shouldUseEmulator() {
  return (process.env.DEVICE_TARGET || 'auto').trim().toLowerCase() === 'emulator';
}

/**
 * @returns {string}
 */
export function getAvdName() {
  return (process.env.AVD_NAME || 'Pixel_4_XL_API_33').trim();
}

/**
 * @returns {string[]}
 */
export function listAvds() {
  const result = spawnSync('emulator', ['-list-avds'], {
    encoding: 'utf8',
    shell,
  });

  if (result.error) {
    throw new Error(
      `emulator не найден. Добавьте %ANDROID_HOME%\\emulator в PATH.\n${result.error.message}`
    );
  }

  return (result.stdout || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * @param {string} avdName
 */
export function ensureAvdExists(avdName = getAvdName()) {
  const avds = listAvds();

  if (!avds.includes(avdName)) {
    throw new Error(
      `AVD «${avdName}» не найден.\n\n` +
        `Доступные эмуляторы Android Studio:\n${avds.map((name) => `  - ${name}`).join('\n') || '  (пусто)'}\n\n` +
        'Создайте Pixel 4 XL API 33 в Device Manager или укажите точное имя в .env → AVD_NAME\n' +
        'Список: npm run emulator:list'
    );
  }
}

/**
 * @returns {string}
 */
function adbDevicesOutput() {
  const result = spawnSync('adb', ['devices'], {
    encoding: 'utf8',
    shell,
  });

  return result.stdout || '';
}

/**
 * @returns {string[]}
 */
export function getRunningEmulatorIds() {
  return adbDevicesOutput()
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^emulator-\S+\s+device$/.test(line))
    .map((line) => line.split(/\s+/)[0]);
}

/**
 * @param {string} name
 * @returns {string}
 */
function normalizeAvdName(name) {
  return name
    .trim()
    .replace(/\s+OK$/i, '')
    .replace(/[_\s-]+/g, '')
    .toLowerCase();
}

/**
 * @param {string} left
 * @param {string} right
 * @returns {boolean}
 */
function avdNamesMatch(left, right) {
  return normalizeAvdName(left) === normalizeAvdName(right);
}

/**
 * @param {string} udid
 * @returns {string}
 */
export function getEmulatorAvdName(udid) {
  const result = spawnSync('adb', ['-s', udid, 'emu', 'avd', 'name'], {
    encoding: 'utf8',
    shell,
  });

  return (result.stdout || '').trim().replace(/\s+OK$/i, '');
}

/**
 * @param {string} avdName
 * @returns {string | null}
 */
export function findRunningEmulatorForAvd(avdName = getAvdName()) {
  for (const udid of getRunningEmulatorIds()) {
    const runningAvd = getEmulatorAvdName(udid);
    if (avdNamesMatch(runningAvd, avdName)) {
      return udid;
    }
  }

  return null;
}

/**
 * @param {number} timeoutMs
 */
async function waitForBootCompleted(timeoutMs = 180000) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const result = spawnSync('adb', ['shell', 'getprop', 'sys.boot_completed'], {
      encoding: 'utf8',
      shell,
    });

    if ((result.stdout || '').trim() === '1') {
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  throw new Error('Эмулятор не загрузился за 3 минуты');
}

/**
 * Запускает AVD из Android Studio (например Pixel 4 XL API 33).
 *
 * @param {string} [avdName]
 * @returns {Promise<string>} emulator udid
 */
export async function ensureEmulatorRunning(avdName = getAvdName()) {
  ensureAvdExists(avdName);

  const alreadyRunning = findRunningEmulatorForAvd(avdName);
  if (alreadyRunning) {
    console.log(`[emulator] уже запущен: ${avdName} (${alreadyRunning})`);
    spawnSync('adb', ['wait-for-device'], { shell });
    return alreadyRunning;
  }

  const otherEmulators = getRunningEmulatorIds();
  if (otherEmulators.length === 1) {
    const udid = otherEmulators[0];
    const runningAvd = getEmulatorAvdName(udid);
    if (avdNamesMatch(runningAvd, avdName)) {
      console.log(
        `[emulator] используем уже запущенный: ${runningAvd} (${udid}) ≈ ${avdName}`
      );
      spawnSync('adb', ['wait-for-device'], { shell });
      return udid;
    }
  }

  if (otherEmulators.length > 0) {
    const names = otherEmulators
      .map((udid) => `${udid} (${getEmulatorAvdName(udid) || 'unknown'})`)
      .join(', ');
    throw new Error(
      `Запущен другой эмулятор: ${names}.\n` +
        `Закройте его или укажите точное AVD_NAME из: npm run emulator:list\n` +
        `Нужен: ${avdName}`
    );
  }

  console.log(`[emulator] запускаем ${avdName} (Android Studio AVD)...`);

  const child = spawn('emulator', ['-avd', avdName, '-no-snapshot-load'], {
    detached: true,
    stdio: 'ignore',
    shell,
  });
  child.unref();

  spawnSync('adb', ['wait-for-device'], { shell });
  await waitForBootCompleted();

  const udid = findRunningEmulatorForAvd(avdName) || getRunningEmulatorIds()[0];
  if (!udid) {
    throw new Error('Эмулятор запущен, но adb не видит устройство');
  }

  console.log(`[emulator] готов: ${avdName} → ${udid}`);
  return udid;
}

/**
 * @returns {void}
 */
export function printAvdList() {
  const avds = listAvds();

  if (avds.length === 0) {
    console.log('AVD не найдены. Создайте эмулятор в Android Studio → Device Manager.');
    return;
  }

  console.log('Доступные AVD (скопируйте имя в .env → AVD_NAME):\n');
  for (const name of avds) {
    console.log(`  - ${name}`);
  }

  console.log('\nПример .env для эмулятора Pixel 4 XL API 33:');
  console.log('DEVICE_TARGET=emulator');
  console.log(`AVD_NAME=${avds[0]}`);
  console.log('ANDROID_PLATFORM_VERSION=13.0');
  console.log('APP_LAUNCH=apk');
}
