#!/usr/bin/env node
/**
 * Тестовая отправка в Telegram — канал Appium results.
 *
 * npm run telegram:test
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { rootDir } from '../helpers/env.js';
import {
  sendTelegramMessage,
  sendTelegramPhoto,
  telegramAppiumChannelData,
} from '../helpers/telegram.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (process.env.TELEGRAM_ENABLED !== 'true') {
  console.error('В .env задайте TELEGRAM_ENABLED=true');
  process.exit(1);
}

const stamp = new Date().toISOString().replace('T', ' ').slice(0, 19);

console.log('Отправка в Appium results…');

await sendTelegramMessage(
  `<b>FSMobile — тест</b>\nВремя: ${stamp}`,
  telegramAppiumChannelData
);
console.log('✓ сообщение отправлено');

const screenshotsDir = path.join(rootDir, 'screenshots');
const pngFiles = fs.existsSync(screenshotsDir)
  ? fs.readdirSync(screenshotsDir).filter((f) => f.endsWith('.png'))
  : [];

if (pngFiles.length > 0 && process.env.TELEGRAM_SEND_PHOTOS !== 'false') {
  const latest = pngFiles
    .map((f) => ({ f, mtime: fs.statSync(path.join(screenshotsDir, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime)[0].f;

  await sendTelegramPhoto(
    path.join(screenshotsDir, latest),
    `<b>FSMobile — тест скриншота</b>\n${latest}`,
    telegramAppiumChannelData,
    'test_screenshot.png'
  );
  console.log(`✓ скриншот отправлен (${latest})`);
} else {
  console.log('— скриншот пропущен (нет файлов в screenshots/)');
}

console.log('\nГотово. Проверьте канал Appium results.');
