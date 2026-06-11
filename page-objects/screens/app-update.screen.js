import { tapAtRatio } from '../../helpers/gestures.js';
import { waitForRnPaint, waitForTextInPage } from '../../helpers/rn.js';
import { BaseScreen } from '../base.screen.js';

const REMIND_LATER_LABEL = 'Напомнить позже';
const UPDATE_TITLE = 'новая версия приложения';

/**
 * Модалка «Доступна новая версия приложения».
 */
export class AppUpdateScreen extends BaseScreen {
  /** Кнопка «Напомнить позже» под жёлтой «Обновить сейчас» (1080x2400, empiric) */
  remindLaterRatio = { x: 0.5, y: 0.72 };

  get elements() {
    return {
      title: `android=new UiSelector().textContains("${UPDATE_TITLE}")`,
      remindLater: `android=new UiSelector().text("${REMIND_LATER_LABEL}")`,
      remindLaterContains: `android=new UiSelector().textContains("${REMIND_LATER_LABEL}")`,
    };
  }

  /**
   * @param {number} [timeout]
   * @returns {Promise<boolean>}
   */
  async isShown(timeout = 2000) {
    if (await waitForTextInPage(this.driver, REMIND_LATER_LABEL, timeout)) {
      return true;
    }

    if (await waitForTextInPage(this.driver, UPDATE_TITLE, timeout)) {
      return true;
    }

    for (const selector of [
      this.elements.title,
      this.elements.remindLater,
      this.elements.remindLaterContains,
    ]) {
      if (await this.isDisplayed(selector, 500)) {
        return true;
      }
    }

    return false;
  }

  /**
   * @returns {Promise<boolean>} true — модалка была и закрыта
   */
  async dismissIfShown() {
    if (!(await this.isShown(2000))) {
      return false;
    }

    const selector = await this._findRemindLaterButton(2000);
    if (selector) {
      await this.click(selector);
    } else {
      await tapAtRatio(this.driver, this.remindLaterRatio);
    }

    await waitForRnPaint(this.driver, 1000);
    return true;
  }

  /**
   * @param {number} timeout
   * @returns {Promise<string | null>}
   */
  async _findRemindLaterButton(timeout) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
      for (const selector of [this.elements.remindLater, this.elements.remindLaterContains]) {
        if (await this.isDisplayed(selector, 400)) {
          return selector;
        }
      }
      await this.driver.pause(200);
    }

    return null;
  }
}
