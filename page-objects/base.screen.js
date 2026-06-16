import { getIdlePause, getSlowMo, uiPause } from '../helpers/visual.js';

/** @typedef {import('webdriverio').Browser} Browser */
/** @typedef {import('webdriverio').ChainablePromiseElement} ChainablePromiseElement */

export class BaseScreen {
  constructor() {
    /** @type {Browser} */
    this.driver = browser;
  }

  /**
   * @param {string} selector
   * @returns {ChainablePromiseElement}
   */
  $(selector) {
    return this.driver.$(selector);
  }

  /**
   * @param {string} selector
   * @param {number} [timeout]
   */
  async click(selector, timeout = 10000) {
    const element = await this.$(selector);
    await element.waitForDisplayed({ timeout });
    await uiPause(this.driver, `клик: ${selector}`);
    await element.click();
    const slowMo = getSlowMo();
    if (slowMo > 0) {
      await this.driver.pause(slowMo);
    }
  }

  /**
   * @param {string} selector
   * @param {string} value
   * @param {number} [timeout]
   */
  async type(selector, value, timeout = 10000) {
    const element = await this.$(selector);
    await element.waitForDisplayed({ timeout });
    await element.setValue(value);
  }

  /**
   * @param {string} selector
   * @param {number} [timeout]
   * @returns {Promise<string>}
   */
  async getText(selector, timeout = 10000) {
    const element = await this.$(selector);
    await element.waitForDisplayed({ timeout });
    return element.getText();
  }

  /**
   * @param {string} selector
   * @param {number} [timeout]
   * @returns {Promise<boolean>}
   */
  async isDisplayed(selector, timeout = 10000) {
    const element = await this.$(selector);
    try {
      await element.waitForDisplayed({ timeout });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Подставляет параметры в шаблон селектора: "text:{name}" + { name: 'Войти' }
   * @param {string} selector
   * @param {Record<string, string>} params
   * @returns {string}
   */
  locator(selector, params = {}) {
    let result = selector;
    for (const [key, value] of Object.entries(params)) {
      result = result.replace(`{${key}}`, value);
    }
    return result;
  }

  /**
   * @param {string[]} selectors
   * @param {number} [timeout]
   */
  async waitForAnyDisplayed(selectors, timeout = 10000) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
      for (const selector of selectors) {
        if (await this.isDisplayed(selector, 1000)) {
          return selector;
        }
      }
      await this.driver.pause(getIdlePause(300));
    }

    throw new Error(`Ни один элемент не появился за ${timeout}ms: ${selectors.join(' | ')}`);
  }

  /**
   * @param {string[]} selectors
   * @param {number} [timeout]
   * @returns {Promise<string>}
   */
  async clickFirstAvailable(selectors, timeout = 10000) {
    const selector = await this.waitForAnyDisplayed(selectors, timeout);
    await this.click(selector);
    return selector;
  }

  /**
   * @param {string[]} selectors
   * @param {number} [timeout]
   */
  async waitForAllHidden(selectors, timeout = 10000) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
      let anyVisible = false;

      for (const selector of selectors) {
        const element = await this.$(selector);
        if (await element.isDisplayed().catch(() => false)) {
          anyVisible = true;
          break;
        }
      }

      if (!anyVisible) {
        return;
      }

      await this.driver.pause(getIdlePause(300));
    }

    throw new Error(`Экран не закрылся за ${timeout}ms — кнопка всё ещё видна`);
  }
}
