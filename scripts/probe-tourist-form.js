/**
 * Быстрый probe pageSource экрана «Данные туристов» (standalone Appium).
 * npm run probe:tourist-form
 */
import { remote } from 'webdriverio';
import { loadProjectEnv } from '../helpers/load-env.js';

loadProjectEnv();

const deviceName = process.env.ANDROID_DEVICE_NAME || '98101FFBA002EV';
const appPackage = process.env.APP_PACKAGE || 'com.tui.fstravel';
const appActivity = process.env.APP_ACTIVITY || 'com.tui.fstravel.MainActivity';

/** @returns {import('@wdio/types').Capabilities} */
function attachCapabilities() {
  return {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': deviceName,
    'appium:udid': deviceName,
    'appium:platformVersion': process.env.ANDROID_PLATFORM_VERSION || '13.0',
    'appium:appPackage': appPackage,
    'appium:appActivity': appActivity,
    'appium:autoGrantPermissions': true,
    'appium:noReset': true,
    'appium:fullReset': false,
    'appium:dontStopAppOnReset': true,
    'appium:autoLaunch': false,
    'appium:newCommandTimeout': 300,
    'appium:ignoreHiddenApiPolicyError': true,
  };
}

const keywords = [
  'Является покупателем',
  'Изменить номер',
  'Покупатель тура',
  'Взрослый 2',
  'Младенец',
  'Адрес проживания',
  'Улучшить свою поездку',
  'Использовать бонусы',
  'Промокод',
  'Итого',
  'К оплате',
  'Продолжить',
  'Фамилия',
  'CheckBox',
  'checked="true"',
];

async function main() {
  const driver = await remote({
    logLevel: 'error',
    hostname: process.env.APPIUM_HOST || '127.0.0.1',
    port: Number(process.env.APPIUM_PORT) || 4723,
    path: '/',
    capabilities: attachCapabilities(),
  });

  try {
    const source = await driver.getPageSource();
    console.log(`pageSource length: ${source.length}`);
    for (const kw of keywords) {
      console.log(`${kw}: ${source.includes(kw) ? 'YES' : 'no'}`);
    }

    const pkg = await driver.getCurrentPackage();
    console.log(`package: ${pkg}`);

    const idx = source.indexOf('Является покупателем');
    if (idx >= 0) {
      console.log('\n--- snippet buyer checkbox ---');
      console.log(source.slice(Math.max(0, idx - 400), idx + 600));
    }
  } finally {
    await driver.deleteSession();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
