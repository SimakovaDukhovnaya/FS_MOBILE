import { appExists, getAppPath, hasInstalledAppConfig } from '../helpers/env.js';

const DEFAULT_PACKAGE = 'com.tui.fstravel';
const DEFAULT_ACTIVITY = 'com.tui.fstravel.MainActivity';

/**
 * @returns {'installed' | 'apk'}
 */
function getLaunchMode() {
  const fromEnv = process.env.APP_LAUNCH?.trim().toLowerCase();
  if (fromEnv === 'apk' || fromEnv === 'installed') {
    return fromEnv;
  }

  if (hasInstalledAppConfig()) {
    return 'installed';
  }

  if (appExists()) {
    return 'apk';
  }

  return 'installed';
}

/**
 * @returns {import('@wdio/types').Capabilities}
 */
export function getAndroidCapabilities() {
  const appPackage = process.env.APP_PACKAGE || DEFAULT_PACKAGE;
  const appActivity = process.env.APP_ACTIVITY || DEFAULT_ACTIVITY;
  const deviceName = process.env.ANDROID_DEVICE_NAME || 'Android Emulator';
  const useUdid = deviceName && !/^android emulator$/i.test(deviceName.trim());
  const launchMode = getLaunchMode();
  const platformVersion = process.env.ANDROID_PLATFORM_VERSION || '13.0';

  /** @type {import('@wdio/types').Capabilities} */
  const capabilities = {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': deviceName,
    'appium:platformVersion': platformVersion,
    'appium:autoGrantPermissions': true,
    'appium:newCommandTimeout': 120,
    'appium:adbExecTimeout': 60000,
    'appium:autoLaunch': true,
    'appium:appPackage': appPackage,
    'appium:appActivity': appActivity,
    'appium:appWaitActivity': appActivity,
    'appium:appWaitDuration': 60000,
    'appium:appWaitForLaunch': true,
    'appium:ignoreHiddenApiPolicyError': true,
  };

  if (useUdid) {
    capabilities['appium:udid'] = deviceName.trim();
  }

  if (launchMode === 'apk') {
    if (!appExists()) {
      throw new Error(
        `APP_LAUNCH=apk, но APK не найден: ${getAppPath()}\n` +
          'Положите файл в artifacts/ или укажите APP_PATH в .env'
      );
    }

    capabilities['appium:app'] = getAppPath();
    capabilities['appium:noReset'] = process.env.APP_NO_RESET === 'true';
    capabilities['appium:fullReset'] = process.env.APP_FULL_RESET === 'true';
  } else {
    capabilities['appium:noReset'] = process.env.APP_NO_RESET !== 'false';
    capabilities['appium:fullReset'] = false;
  }

  console.log(
    `[capabilities] launch=${launchMode} package=${appPackage} activity=${appActivity}` +
      `${useUdid ? ` udid=${deviceName.trim()}` : ''}` +
      `${capabilities['appium:app'] ? ` app=${capabilities['appium:app']}` : ''}`
  );

  return capabilities;
}
