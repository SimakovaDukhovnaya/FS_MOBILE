/**
 * Паузы для UI-режима — чтобы видеть действия в окне эмулятора.
 */
export function isUiMode() {
  return process.env.UI_MODE === 'true';
}

export function getSlowMo() {
  if (!isUiMode()) {
    return 0;
  }
  return Number(process.env.SLOW_MO || 400);
}

export function getActionPause() {
  if (!isUiMode()) {
    return 0;
  }
  return Number(process.env.ACTION_PAUSE || 200);
}

/**
 * Фиксированные паузы в page objects.
 * Быстрый режим — минимум; UI — короче старых 1500/800, но шаги ещё видны.
 *
 * @param {number} defaultMs
 */
export function getIdlePause(defaultMs) {
  if (isUiMode()) {
    if (defaultMs >= 2000) {
      return 700;
    }

    if (defaultMs >= 1000) {
      return 450;
    }

    if (defaultMs >= 500) {
      return 250;
    }

    return Math.min(defaultMs, 150);
  }

  if (defaultMs >= 2000) {
    return 400;
  }

  if (defaultMs >= 1000) {
    return 250;
  }

  if (defaultMs >= 500) {
    return 100;
  }

  return 0;
}

/**
 * @param {import('webdriverio').Browser} driver
 * @param {number} ms
 */
export async function idlePause(driver, ms) {
  const delay = getIdlePause(ms);
  if (delay > 0) {
    await driver.pause(delay);
  }
}

/**
 * @param {import('webdriverio').Browser} driver
 * @param {string} [label]
 */
export async function uiPause(driver, label) {
  const ms = getActionPause();
  if (ms <= 0) {
    return;
  }
  if (label) {
    console.log(`[UI] ${label} — пауза ${ms}ms`);
  }
  await driver.pause(ms);
}
