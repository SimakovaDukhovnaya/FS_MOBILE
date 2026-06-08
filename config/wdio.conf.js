import path from 'path';
import { fileURLToPath } from 'url';
import { getAndroidCapabilities } from './capabilities.android.js';
import { canRunTests } from '../helpers/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testsDir = path.join(__dirname, '../tests');

export const config = {
  runner: 'local',
  specs: [path.join(testsDir, '**/*.spec.js')],
  exclude: [],
  maxInstances: 1,
  capabilities: [getAndroidCapabilities()],
  logLevel: 'info',
  bail: 0,
  waitforTimeout: 10000,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 2,
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: {
    ui: 'bdd',
    timeout: 180000,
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

  afterTest: async function (test, _context, { error }) {
    if (error || process.env.UI_MODE === 'true') {
      const fs = await import('fs');
      const dir = path.join(__dirname, '../screenshots');
      fs.mkdirSync(dir, { recursive: true });
      const shot = await browser.takeScreenshot();
      const name = `${error ? 'fail' : 'ui'}-${Date.now()}.png`;
      fs.writeFileSync(path.join(dir, name), shot, 'base64');
      console.log(`[screenshot] ${path.join(dir, name)}`);
    }
  },
};
