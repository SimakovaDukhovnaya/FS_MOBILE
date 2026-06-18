#!/usr/bin/env node
/**
 * Авторизация через Appium + AuthScreen (setValue, не adb input text).
 * Модалка «Вход» должна быть уже открыта на экране.
 *
 * npm run probe:auth
 */
import { remote } from 'webdriverio';
import { loadProjectEnv } from '../helpers/load-env.js';
import { getTestUserCredentials } from '../helpers/test-user.js';
import { AuthScreen } from '../page-objects/screens/auth.screen.js';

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

async function deleteStaleSessions() {
  try {
    const res = await fetch(`http://${process.env.APPIUM_HOST || '127.0.0.1'}:${process.env.APPIUM_PORT || 4723}/sessions`);
    const data = await res.json();
    for (const session of data.value || []) {
      await fetch(
        `http://${process.env.APPIUM_HOST || '127.0.0.1'}:${process.env.APPIUM_PORT || 4723}/session/${session.id}`,
        { method: 'DELETE' },
      );
      console.log(`[probe:auth] закрыта старая сессия ${session.id}`);
    }
  } catch {
    // appium может быть недоступен — попробуем подключиться
  }
}

async function main() {
  await deleteStaleSessions();

  const driver = await remote({
    logLevel: 'error',
    hostname: process.env.APPIUM_HOST || '127.0.0.1',
    port: Number(process.env.APPIUM_PORT) || 4723,
    path: '/',
    capabilities: attachCapabilities(),
  });

  globalThis.browser = driver;

  try {
    await driver.activateApp(appPackage);
    await driver.pause(500);

    const auth = new AuthScreen();
    const { email, password } = getTestUserCredentials();

    await auth.waitForLoaded(15000);
    if (!(await auth.isLoginModalVisible())) {
      throw new Error('Модалка «Вход» не видна — откройте её (Перейти к данным туристов)');
    }

    console.log(`[probe:auth] ввод ${email}`);
    await auth.fillEmail(email);
    await auth.fillPassword(password);
    await auth.tapLogin();

    await driver.pause(3000);

    if (await auth.isLoginModalVisible()) {
      throw new Error('Модалка «Вход» всё ещё открыта — авторизация не прошла');
    }

    console.log('[probe:auth] авторизация прошла, модалка закрыта');
  } finally {
    await driver.deleteSession();
  }
}

main().catch((error) => {
  console.error('[probe:auth]', error.message);
  process.exit(1);
});
