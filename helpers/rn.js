/**
 * React Native часто не отдаёт тексты в UiSelector, но они есть в page source.
 *
 * @param {import('webdriverio').Browser} driver
 * @param {string} text
 * @param {number} [timeout]
 */
export async function waitForTextInPage(driver, text, timeout = 5000) {
  const deadline = Date.now() + timeout;

  while (Date.now() < deadline) {
    const source = await driver.getPageSource();
    if (source.includes(text)) {
      return true;
    }
    await driver.pause(400);
  }

  return false;
}

/**
 * @param {import('webdriverio').Browser} driver
 * @param {string} text
 * @param {number} [timeout]
 */
export async function waitForTextHiddenInPage(driver, text, timeout = 3000) {
  const deadline = Date.now() + timeout;

  while (Date.now() < deadline) {
    const source = await driver.getPageSource();
    if (!source.includes(text)) {
      return true;
    }
    await driver.pause(400);
  }

  return false;
}

/**
 * @param {import('webdriverio').Browser} driver
 * @param {number} [pauseMs]
 */
export async function waitForRnPaint(driver, pauseMs = 2500) {
  await driver.pause(pauseMs);
}
