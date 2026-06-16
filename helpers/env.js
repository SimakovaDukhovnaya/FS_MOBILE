import fs from 'fs';
import path from 'path';
import { loadProjectEnv, rootDir } from './load-env.js';

loadProjectEnv();

export { rootDir };

/**
 * @returns {string}
 */
export function getAppPath() {
  const fromEnv = process.env.APP_PATH;
  if (fromEnv && path.isAbsolute(fromEnv)) {
    return fromEnv;
  }
  if (fromEnv) {
    return path.resolve(rootDir, fromEnv);
  }
  return path.resolve(rootDir, 'artifacts/app.apk');
}

export function appExists() {
  return fs.existsSync(getAppPath());
}

export function hasInstalledAppConfig() {
  return Boolean(process.env.APP_PACKAGE && process.env.APP_ACTIVITY);
}

export function canRunTests() {
  return appExists() || hasInstalledAppConfig();
}
