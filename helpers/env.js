import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const rootDir = path.resolve(__dirname, '..');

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

/**
 * @returns {{ email: string, password: string } | null}
 */
export function getLoginCredentials() {
  const email = process.env.LOGIN_EMAIL?.trim();
  const password = process.env.LOGIN_PASSWORD;

  if (!email || !password) {
    return null;
  }

  return { email, password };
}
