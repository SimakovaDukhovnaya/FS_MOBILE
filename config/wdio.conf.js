import path from 'path';
import os from 'os';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { loadProjectEnv } from '../helpers/load-env.js';
import { canRunTests } from '../helpers/env.js';
import { getActionPause, getSlowMo, isUiMode } from '../helpers/visual.js';
import { isTestItEnabled } from '../helpers/testit.js';
import {
  finishTestItRun,
  reportTestItResult,
  startTestItRun,
} from '../helpers/testit-wdio-report.js';
import { beginTestItStepRecording } from '../helpers/testit-steps.js';
import { getAndroidCapabilities } from './capabilities.android.js';
import {
  clearReport,
  consumeRunReport,
  formatFailureCaption,
  formatFailureMessage,
  formatFailurePlain,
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

loadProjectEnv();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testsDir = path.join(__dirname, '../tests');
const screenshotsDir = path.join(__dirname, '../screenshots');
const telegramOnly = isTelegramOnly();
const testItEnabled = isTestItEnabled();

/**
 * Короткое сообщение для Telegram — шаг + одна строка причины, без стека.
 *
 * @param {Error | undefined} error
 * @param {import('mocha').Test} test
 * @returns {string}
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

  const message = (error.message || String(error)).trim();
  const stepMatch = message.match(/^\[([^\]]+)\]\s*([\s\S]*)$/);

  if (stepMatch) {
    const firstLine = stepMatch[2].split('\n').map((line) => line.trim()).find(Boolean) ?? '';
    const clean = firstLine.replace(/^Error:\s*/i, '');
    return `[${stepMatch[1]}] ${clean}`;
  }

  return message.split('\n').map((line) => line.trim()).find(Boolean) ?? message;
}

export const config = {
  runner: 'local',
  specs: [path.join(testsDir, '**/*.spec.js')],
  exclude: [path.join(testsDir, 'testit-smoke.spec.js')],
  maxInstances: 1,
  capabilities: [getAndroidCapabilities()],
  logLevel: isUiMode() || telegramOnly ? 'warn' : 'info',
  bail: 0,
  waitforTimeout: 10000,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 2,
  framework: 'mocha',
  reporters: telegramOnly ? ['dot'] : ['spec'],
  mochaOpts: {
    ui: 'bdd',
    timeout: Number(process.env.TEST_TIMEOUT_MS) || 3600000,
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
    if (testItEnabled) {
      console.log(
        `[testit] результаты → ${process.env.TMS_URL} (adapterMode=${process.env.TMS_ADAPTER_MODE || 1})`
      );
      await startTestItRun();
    }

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
    }
  },

  onPrepare() {
    initReport();

    if (isTelegramEnabled()) {
      console.log('[telegram] результат прогона → одно сообщение в Appium results');
    }
  },

  beforeTest: function () {
    if (testItEnabled) {
      beginTestItStepRecording();
    }
  },

  afterTest: async function (test, _context, { error, passed }) {
    if (!error && passed) {
      if (isUiMode() && !telegramOnly) {
        try {
          fs.mkdirSync(screenshotsDir, { recursive: true });
          const shot = await browser.takeScreenshot();
          const screenshotPath = path.join(screenshotsDir, `ui-${Date.now()}.png`);
          fs.writeFileSync(screenshotPath, shot, 'base64');
          console.log(`[screenshot] ${screenshotPath}`);
        } catch (screenshotError) {
          console.warn('[screenshot] не удалось сохранить UI-скрин:', screenshotError.message);
        }
      }

      recordSuccess({
        title: test.title,
        parentTitle: test.parent?.title,
      });
    } else if (error) {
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
    }

    if (testItEnabled) {
      try {
        await reportTestItResult(test, { error, passed });
      } catch (testItError) {
        console.warn('[testit] не удалось отправить результат теста:', testItError.message);
      }
    }
  },

  after: async function () {
    if (testItEnabled) {
      await finishTestItRun();
    }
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
          await sendTelegramMessage(formatFailureMessage(failure));
        }
      } catch (telegramError) {
        console.warn('[telegram] не удалось отправить отчёт о падении:', telegramError.message);

        try {
          await sendTelegramMessage(formatFailurePlain(failure), { parseMode: null });
        } catch (fallbackError) {
          console.warn('[telegram] fallback без HTML тоже не удался:', fallbackError.message);
        }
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
