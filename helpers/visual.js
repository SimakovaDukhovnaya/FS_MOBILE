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
  return Number(process.env.SLOW_MO || 1500);
}

export function getActionPause() {
  if (!isUiMode()) {
    return 0;
  }
  return Number(process.env.ACTION_PAUSE || 800);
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
