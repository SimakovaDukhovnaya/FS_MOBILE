import path from 'path';
import os from 'os';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { canRunTests } from '../helpers/env.js';
import { getAndroidCapabilities } from './capabilities.android.js';
import {
  clearReport,
  consumeRunReport,
  formatFailureCaption,
  formatSuccessMessage,
  initReport,
  recordFailure,
  recordSuccess,
} from '../helpers/telegram-report.js';
import {
  isTelegramEnabled,
  isTelegramOnly,
  sendTelegramMessage,
  sendTelegramPhoto,
} from '../helpers/telegram.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testsDir = path.join(__dirname, '../tests');
const screenshotsDir = path.join(__dirname, '../screenshots');
const telegramOnly = isTelegramOnly();

/**
 * @param {Error | undefined} error
 * @param {Mocha.Test} test
 */
function formatTestError(error, test) {
  if (!error) {
    return 'Неизвестная ошибка';
  }

  if (error.message === 'Timeout') {
    const timeoutMs = test.timeout?.() ?? test.parent?.timeout?.();
    return timeoutMs
      ? `Превышен timeout теста (${timeoutMs} ms)`
      : 'Превышен timeout теста';
  }

  return error.message || String(error);
}

export const config = {
  runner: 'local',
  specs: [path.join(testsDir, '**/*.spec.js')],
  exclude: [],
  maxInstances: 1,
  capabilities: [getAndroidCapabilities()],
  logLevel: telegramOnly ? 'warn' : 'info',
  bail: 0,
  waitforTimeout: 10000,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 2,
  framework: 'mocha',
  reporters: telegramOnly ? ['dot'] : ['spec'],
  mochaOpts: {
    ui: 'bdd',
    timeout: Number(process.env.TEST_TIMEOUT_MS) || 900000,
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

  onPrepare() {
    initReport();

    if (isTelegramEnabled()) {
      console.log('[telegram] результат прогона → одно сообщение в Appium results');
    }
  },

  afterTest: async function (test, _context, { error, passed }) {
    if (!error && passed) {
      recordSuccess({
        title: test.title,
        parentTitle: test.parent?.title,
      });
      return;
    }

    if (!error) {
      return;
    }

    /** @type {string | null} */
    let screenshotPath = null;
    let tempScreenshot = false;

    try {
      const shot = await browser.takeScreenshot();
      if (telegramOnly) {
        screenshotPath = path.join(os.tmpdir(), `fsmobile-fail-${Date.now()}.png`);
        fs.writeFileSync(screenshotPath, shot, 'base64');
        tempScreenshot = true;
      } else {
        fs.mkdirSync(screenshotsDir, { recursive: true });
        screenshotPath = path.join(screenshotsDir, `fail-${Date.now()}.png`);
        fs.writeFileSync(screenshotPath, shot, 'base64');
        console.log(`[screenshot] ${screenshotPath}`);
      }
    } catch (screenshotError) {
      console.warn('[telegram] скриншот недоступен:', screenshotError.message);
    }

    recordFailure({
      title: test.title,
      parentTitle: test.parent?.title,
      message: formatTestError(error, test),
      screenshotPath,
      tempScreenshot,
    });
  },

  onComplete: async function () {
    if (!isTelegramEnabled()) {
      clearReport();
      return;
    }

    const { failure, successes } = consumeRunReport();

    if (failure) {
      try {
        if (
          failure.screenshotPath &&
          fs.existsSync(failure.screenshotPath) &&
          process.env.TELEGRAM_SEND_PHOTOS !== 'false'
        ) {
          await sendTelegramPhoto(failure.screenshotPath, formatFailureCaption(failure));
        } else {
          await sendTelegramMessage(formatFailureCaption(failure));
        }
      } catch (telegramError) {
        console.warn('[telegram] не удалось отправить отчёт о падении:', telegramError.message);
      } finally {
        if (
          failure.tempScreenshot &&
          failure.screenshotPath &&
          fs.existsSync(failure.screenshotPath)
        ) {
          fs.unlinkSync(failure.screenshotPath);
        }
      }

      return;
    }

    if (successes.length === 0) {
      console.warn('[telegram] нет данных прогона — сообщение не отправлено');
      return;
    }

    try {
      await sendTelegramMessage(formatSuccessMessage(successes));
    } catch (telegramError) {
      console.warn('[telegram] не удалось отправить отчёт об успехе:', telegramError.message);
    }
  },
};
