import fs from 'fs';
import os from 'os';
import path from 'path';

/**
 * @returns {string[]}
 */
function defaultAndroidHomeCandidates() {
  const home = os.homedir();

  if (process.platform === 'win32') {
    const candidates = [];
    if (process.env.LOCALAPPDATA) {
      candidates.push(path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk'));
    }
    if (process.env.USERPROFILE) {
      candidates.push(path.join(process.env.USERPROFILE, 'AppData', 'Local', 'Android', 'Sdk'));
    }
    return candidates;
  }

  if (process.platform === 'darwin') {
    return [
      path.join(home, 'Library', 'Android', 'sdk'),
      '/opt/homebrew/share/android-commandlinetools',
    ];
  }

  return [path.join(home, 'Android', 'Sdk')];
}

/**
 * @returns {string}
 */
export function detectAndroidHome() {
  for (const key of ['ANDROID_HOME', 'ANDROID_SDK_ROOT']) {
    const value = process.env[key];
    if (value && fs.existsSync(value)) {
      return value;
    }
  }

  return defaultAndroidHomeCandidates().find((candidate) => fs.existsSync(candidate)) || '';
}

/**
 * @param {string} androidHome
 * @returns {string[]}
 */
function androidToolPaths(androidHome) {
  const relativePaths = [
    path.join('cmdline-tools', 'latest', 'bin'),
    path.join('cmdline-tools', 'bin'),
    path.join('tools', 'bin'),
    'platform-tools',
    'emulator',
  ];

  return relativePaths
    .map((relativePath) => path.join(androidHome, relativePath))
    .filter((toolPath) => fs.existsSync(toolPath));
}

/**
 * Прописать ANDROID_HOME / ANDROID_SDK_ROOT и добавить SDK в PATH.
 * Работает на Windows, macOS и Linux.
 */
export function applyAndroidEnv() {
  const androidHome = detectAndroidHome();
  if (!androidHome) {
    return { androidHome: '', updatedPath: false };
  }

  process.env.ANDROID_HOME = androidHome;
  process.env.ANDROID_SDK_ROOT = process.env.ANDROID_SDK_ROOT || androidHome;

  const pathSep = process.platform === 'win32' ? ';' : ':';
  const existingPath = process.env.PATH || process.env.Path || '';
  const extraPaths = androidToolPaths(androidHome).filter(
    (toolPath) => !existingPath.split(pathSep).includes(toolPath)
  );

  if (extraPaths.length > 0) {
    const nextPath = [...extraPaths, existingPath].filter(Boolean).join(pathSep);
    process.env.PATH = nextPath;
    if (process.platform === 'win32') {
      process.env.Path = nextPath;
    }
  }

  if (!process.env.AVD_NAME) {
    process.env.AVD_NAME = 'mobile_ui';
  }

  return { androidHome, updatedPath: extraPaths.length > 0 };
}
