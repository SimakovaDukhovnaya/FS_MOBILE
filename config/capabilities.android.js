import { appExists, getAppPath, hasInstalledAppConfig } from '../helpers/env.js';

/**
 * @returns {import('@wdio/types').Capabilities}
 */
export function getAndroidCapabilities() {
  const capabilities = {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': process.env.ANDROID_DEVICE_NAME || 'Android Emulator',
    'appium:platformVersion': process.env.ANDROID_PLATFORM_VERSION || '13.0',
    'appium:autoGrantPermissions': true,
    'appium:newCommandTimeout': 120,
    'appium:adbExecTimeout': 60000,
  };

  if (appExists()) {
    capabilities['appium:app'] = getAppPath();
    capabilities['appium:appWaitActivity'] = process.env.APP_ACTIVITY || 'com.tui.fstravel.MainActivity';
    capabilities['appium:appWaitDuration'] = 60000;
    capabilities['appium:appWaitForLaunch'] = true;
  } else if (hasInstalledAppConfig()) {
    capabilities['appium:appPackage'] = process.env.APP_PACKAGE;
    capabilities['appium:appActivity'] = process.env.APP_ACTIVITY;
    capabilities['appium:noReset'] = true;
  }

  return capabilities;
}
