#!/usr/bin/env node
/**
 * Интерактивный probe через adb — без WDIO-прогона и без перезапуска приложения.
 *
 * npm run probe -- look
 * npm run probe -- tap "Начать"
 * npm run probe -- tap @540,1200
 * npm run probe -- record "описание" --selector 'android=new UiSelector().text("Начать")'
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { loadProjectEnv } from '../helpers/load-env.js';

loadProjectEnv();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');
const screenshotsDir = path.join(rootDir, 'screenshots');
const recordsPath = path.join(rootDir, 'records', 'interactive-actions.jsonl');

const udid = process.env.ANDROID_DEVICE_NAME || '98101FFBA002EV';

/**
 * @param {string[]} args
 * @param {BufferEncoding} [encoding]
 */
function adb(args, encoding) {
  return execFileSync('adb', ['-s', udid, ...args], {
    encoding: encoding ?? 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
}

function cmdLook() {
  fs.mkdirSync(screenshotsDir, { recursive: true });
  const screenshotPath = path.join(screenshotsDir, `probe-${Date.now()}.png`);
  const png = execFileSync('adb', ['-s', udid, 'exec-out', 'screencap', '-p'], {
    encoding: 'buffer',
    maxBuffer: 20 * 1024 * 1024,
  });
  fs.writeFileSync(screenshotPath, png);

  /** @type {string} */
  let xml = '';
  try {
    adb(['shell', 'uiautomator', 'dump', '/sdcard/window_dump.xml']);
    xml = adb(['exec-out', 'cat', '/sdcard/window_dump.xml']);
  } catch {
    console.warn('[probe] UI dump недоступен (занят Appium?) — только скриншот');
  }

  const texts = xml
    ? [...xml.matchAll(/text="([^"]{1,80})"/g)]
        .map((m) => m[1].trim())
        .filter((t) => t && !/^[\d\s.,₽$€%]+$/.test(t))
    : [];
  const uniqueTexts = [...new Set(texts)].slice(0, 40);

  const clickable = [...xml.matchAll(/clickable="true"[^>]*text="([^"]*)"/g)]
    .map((m) => m[1].trim())
    .filter(Boolean);
  const uniqueClickable = [...new Set(clickable)].slice(0, 25);

  let focus = '';
  try {
    focus = adb(['shell', 'dumpsys', 'window']).match(/mCurrentFocus=([^\n]+)/)?.[1]?.trim() || '';
  } catch {
    // ignore
  }

  console.log(`[probe] screenshot: ${screenshotPath}`);
  if (focus) console.log('[probe] focus:', focus);
  console.log('[probe] visible texts:', uniqueTexts.join(' | ') || '(нет)');
  console.log('[probe] clickable texts:', uniqueClickable.join(' | ') || '(нет)');

  return screenshotPath;
}

/**
 * @param {string} target
 */
function cmdTap(target) {
  const coordMatch = target.match(/^@(\d+),(\d+)$/);
  if (coordMatch) {
    const x = Number(coordMatch[1]);
    const y = Number(coordMatch[2]);
    adb(['shell', 'input', 'tap', String(x), String(y)]);
    console.log(`[probe] tap @(${x},${y})`);
    return { kind: 'coords', x, y };
  }

  let xml = '';
  try {
    adb(['shell', 'uiautomator', 'dump', '/sdcard/window_dump.xml']);
    xml = adb(['exec-out', 'cat', '/sdcard/window_dump.xml']);
  } catch {
    throw new Error(
      'UI dump недоступен (вероятно, занят Appium). Используйте координаты: npm run probe -- tap @x,y'
    );
  }

  let node = null;
  if (target.startsWith('bounds=')) {
    node = xml.match(new RegExp(`<node[^>]*${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^>]*/>`));
  } else {
    const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    node = xml.match(
      new RegExp(`<node[^>]*text="${escaped}"[^>]*clickable="true"[^>]*/>|<node[^>]*clickable="true"[^>]*text="${escaped}"[^>]*/>`)
    );
    if (!node) {
      node = xml.match(new RegExp(`<node[^>]*text="${escaped}"[^>]*/>`));
    }
  }

  if (!node) {
    throw new Error(`Элемент «${target}» не найден в UI dump. Попробуйте координаты @x,y`);
  }

  const bounds = node[0].match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
  if (!bounds) {
    throw new Error(`Не удалось прочитать bounds для «${target}»`);
  }

  const x = Math.round((Number(bounds[1]) + Number(bounds[3])) / 2);
  const y = Math.round((Number(bounds[2]) + Number(bounds[4])) / 2);
  adb(['shell', 'input', 'tap', String(x), String(y)]);
  console.log(`[probe] tap «${target}» @(${x},${y})`);
  return { kind: 'text', target, x, y };
}

/** @param {Record<string, unknown>} entry */
function cmdRecord(entry) {
  fs.mkdirSync(path.dirname(recordsPath), { recursive: true });
  const line = JSON.stringify({ ...entry, recordedAt: new Date().toISOString() }) + '\n';
  fs.appendFileSync(recordsPath, line, 'utf8');
  console.log(`[probe] записано → ${recordsPath}`);
  console.log(JSON.stringify(entry, null, 2));
}

/** @param {string[]} argv */
function parseArgs(argv) {
  const [command, ...rest] = argv;
  const options = {};
  const positional = [];

  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '--selector' && rest[i + 1]) {
      options.selector = rest[++i];
    } else if (rest[i] === '--note' && rest[i + 1]) {
      options.note = rest[++i];
    } else if (rest[i] === '--coords' && rest[i + 1]) {
      options.coords = rest[++i];
    } else {
      positional.push(rest[i]);
    }
  }

  return { command, positional, options };
}

async function main() {
  const { command, positional, options } = parseArgs(process.argv.slice(2));

  if (!command || command === 'help') {
    console.log(`Использование (adb, приложение не перезапускается):
  npm run probe -- look
  npm run probe -- tap "Текст кнопки"
  npm run probe -- tap @540,1200
  npm run probe -- record "описание" --selector 'android=...' --coords "540,1200"`);
    return;
  }

  if (command === 'record') {
    cmdRecord({
      description: positional[0] || options.note || 'шаг',
      selector: options.selector || null,
      coords: options.coords || null,
      note: options.note || null,
    });
    return;
  }

  if (command === 'look') {
    cmdLook();
    return;
  }

  if (command === 'tap') {
    const target = positional[0];
    if (!target) {
      throw new Error('Укажите текст или координаты @x,y');
    }
    cmdTap(target);
    await new Promise((r) => setTimeout(r, 500));
    cmdLook();
    return;
  }

  throw new Error(`Неизвестная команда: ${command}`);
}

main().catch((error) => {
  console.error('[probe]', error.message);
  process.exit(1);
});
