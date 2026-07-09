/**
 * Ожидание конкретного состояния UI — без sleep.
 *
 * @param {import('webdriverio').Browser} driver
 * @param {() => Promise<boolean>} predicate
 * @param {{ timeout?: number, interval?: number, label?: string }} [options]
 */
export async function waitForState(driver, predicate, options = {}) {
  const { timeout = 30000, interval = 500, label = 'состояние приложения' } = options;

  await driver.waitUntil(predicate, {
    timeout,
    interval,
    timeoutMsg: `Не дождались: ${label}`,
  });
}

/**
 * @param {import('webdriverio').Browser} driver
 * @param {() => Promise<boolean>} predicate
 * @param {{ timeout?: number, interval?: number, label?: string }} [options]
 * @returns {Promise<boolean>}
 */
export async function waitForStateOrTimeout(driver, predicate, options = {}) {
  const { timeout = 30000, interval = 500 } = options;

  try {
    await driver.waitUntil(predicate, { timeout, interval });
    return true;
  } catch {
    return false;
  }
}
