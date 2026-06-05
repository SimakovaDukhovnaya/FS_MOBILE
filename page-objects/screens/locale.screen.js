import { tapAtRatio } from '../../helpers/gestures.js';
import { BaseScreen } from '../base.screen.js';

const CONTINUE_LABEL = 'Продолжить';

/**
 * Экран выбора региона (Fun&Sun).
 *
 * В APK тексты не попадают в accessibility tree (React Native без labels),
 * поэтому кнопка «Продолжить» нажимается по координатам экрана.
 */
export class LocaleScreen extends BaseScreen {
  /** Центр жёлтой кнопки «Продолжить» (1080x2400, empiric) */
  continueButtonRatio = { x: 0.5, y: 0.92 };

  get elements() {
    return {
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
      continueButton: `android=new UiSelector().text("${CONTINUE_LABEL}")`,
      continueButtonContains: `android=new UiSelector().textContains("${CONTINUE_LABEL}")`,
    };
  }

  /**
   * Ждём окончания сплэша (ProgressBar) и отрисовки RN-экрана.
   * @param {number} [timeout]
   */
  async waitForLoaded(timeout = 90000) {
    const loader = await this.$(this.elements.loader);

    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // лоадер мог не появиться — продолжаем
    }

    // RN рисует UI без text/content-desc в UiAutomator
    await this.driver.pause(3000);
  }

  /**
   * @param {number} [timeout]
   */
  async tapContinue(timeout = 15000) {
    const textSelector = await this._findContinueByText(timeout);
    if (textSelector) {
      await this.click(textSelector);
      return textSelector;
    }

    const point = await tapAtRatio(this.driver, this.continueButtonRatio);
    return `tap@(${point.x},${point.y})`;
  }

  /**
   * @param {number} timeout
   * @returns {Promise<string | null>}
   */
  async _findContinueByText(timeout) {
    const deadline = Date.now() + Math.min(timeout, 5000);

    while (Date.now() < deadline) {
      for (const selector of [this.elements.continueButton, this.elements.continueButtonContains]) {
        if (await this.isDisplayed(selector, 500)) {
          return selector;
        }
      }
      await this.driver.pause(300);
    }

    return null;
  }

  /**
   * После тапа ждём переход (следующий онбординг-экран).
   * @param {number} [timeout]
   */
  async waitForDismissed(timeout = 15000) {
    await this.driver.pause(2000);

    const loader = await this.$(this.elements.loader);
    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // переход без лоадера
    }

    await this.driver.pause(1500);
  }
}
