import path from 'path';
import { fileURLToPath } from 'url';
import { loadProjectEnv } from '../helpers/load-env.js';
import { canRunTests } from '../helpers/env.js';
import { getActionPause, getSlowMo, isUiMode } from '../helpers/visual.js';

loadProjectEnv();
import { getAndroidCapabilities } from './capabilities.android.js';
import {
  appendReport,
  clearReport,
  getReport,
  initReport,
} from '../helpers/telegram-report.js';
import {
  isTelegramEnabled,
  sendTelegramMessage,
  sendTelegramPhoto,
} from '../helpers/telegram.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testsDir = path.join(__dirname, '../tests');
const screenshotsDir = path.join(__dirname, '../screenshots');

export const config = {
  runner: 'local',
  specs: [path.join(testsDir, '**/*.spec.js')],
  exclude: [],
  maxInstances: 1,
  capabilities: [getAndroidCapabilities()],
  logLevel: isUiMode() ? 'warn' : 'info',
  bail: 0,
  waitforTimeout: 10000,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 2,
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: {
    ui: 'bdd',
    timeout: 300000,
  },

  services: [
    [
      'appium',
      {
        args: {
          relaxedSecurity: true,
        },
        command: 'appium',
      },
    ],
  ],

  beforeSession() {
    if (!canRunTests()) {
      throw new Error(
        'Нет APK и не заданы APP_PACKAGE/APP_ACTIVITY.\n' +
          'Положите APK в artifacts/app.apk или скопируйте .env.example → .env и заполните переменные.'
      );
    }
  },

  before: async function () {
    const expectedPackage = process.env.APP_PACKAGE || 'com.tui.fstravel';
    const actualPackage = await browser.getCurrentPackage();
    const udid = browser.capabilities['appium:udid'] || process.env.ANDROID_DEVICE_NAME;

    if (actualPackage !== expectedPackage) {
      throw new Error(
        `Appium открыл «${actualPackage}», ожидался «${expectedPackage}» на устройстве ${udid}.\n` +
          'Проверьте APP_LAUNCH=installed, APP_PACKAGE и что подключён нужный телефон.'
      );
    }

    console.log(`[appium] сессия на устройстве ${udid}, package=${actualPackage}`);

    if (isUiMode()) {
      console.log(
        `[UI] режим включён — ACTION_PAUSE=${getActionPause()}ms, SLOW_MO=${getSlowMo()}ms`
      );
    } else {
      console.log(
        '[UI] режим выключен — в .env задайте UI_MODE=true или запускайте с флагом --ui'
      );
    }
  },

  onPrepare(_config, capabilities) {
    const cap = capabilities[0] || {};
    initReport({
      platform: cap.platformName || 'Android',
      device: cap['appium:deviceName'] || process.env.ANDROID_DEVICE_NAME,
    });

    if (isTelegramEnabled()) {
      console.log('[telegram] отчёты включены → канал Appium results');
    }
  },

  afterTest: async function (test, _context, { error, passed }) {
    const fs = await import('fs');
    fs.mkdirSync(screenshotsDir, { recursive: true });

    let screenshotPath;

    if (error || isUiMode()) {
      const shot = await browser.takeScreenshot();
      const name = `${error ? 'fail' : 'ui'}-${Date.now()}.png`;
      screenshotPath = path.join(screenshotsDir, name);
      fs.writeFileSync(screenshotPath, shot, 'base64');
      console.log(`[screenshot] ${screenshotPath}`);
    }

    const status = passed && !error ? '🟢 passed' : '❌ failed';
    let reportBlock = `\n<b>${test.title}</b>\n${status}`;

    if (error?.message) {
      reportBlock += `\n<code>${escapeHtml(error.message.slice(0, 500))}</code>`;
    }

    appendReport(reportBlock);

    if (isTelegramEnabled() && error && screenshotPath) {
      try {
        await sendTelegramPhoto(
          screenshotPath,
          `<b>${escapeHtml(test.title)}</b>\n${escapeHtml(error.message?.slice(0, 300) || 'failed')}`
        );
      } catch (telegramError) {
        console.warn('[telegram] не удалось отправить скриншот:', telegramError.message);
      }
    }
  },

  onComplete: async function () {
    if (!isTelegramEnabled()) {
      clearReport();
      return;
    }

    try {
      await sendTelegramMessage(getReport());
    } catch (telegramError) {
      console.warn('[telegram] не удалось отправить отчёт:', telegramError.message);
    } finally {
      clearReport();
    }
  },
};

/**
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}
