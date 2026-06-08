import { tapAtRatio } from '../../helpers/gestures.js';
import { BaseScreen } from '../base.screen.js';

const START_LABEL = 'Начать';

/**
 * Онбординг после экрана локали.
 *
 * RN не отдаёт тексты в accessibility tree — кнопка «Начать» нажимается по координатам.
 */
export class OnboardingScreen extends BaseScreen {
  /** Белая кнопка «Начать» внизу экрана (1080x2400, empiric) */
  startButtonRatio = { x: 0.5, y: 0.875 };

  get elements() {
    return {
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
      startButton: `android=new UiSelector().text("${START_LABEL}")`,
      startButtonContains: `android=new UiSelector().textContains("${START_LABEL}")`,
    };
  }

  /**
   * @param {number} [timeout]
   */
  async waitForLoaded(timeout = 30000) {
    const loader = await this.$(this.elements.loader);

    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // лоадер мог не появиться
    }

    await this.driver.pause(2000);
  }

  /**
   * @param {number} [timeout]
   */
  async tapStart(timeout = 15000) {
    const textSelector = await this._findStartByText(timeout);
    if (textSelector) {
      await this.click(textSelector);
      return textSelector;
    }

    const point = await tapAtRatio(this.driver, this.startButtonRatio);
    return `tap@(${point.x},${point.y})`;
  }

  /**
   * @param {number} timeout
   * @returns {Promise<string | null>}
   */
  async _findStartByText(timeout) {
    const deadline = Date.now() + Math.min(timeout, 5000);

    while (Date.now() < deadline) {
      for (const selector of [this.elements.startButton, this.elements.startButtonContains]) {
        if (await this.isDisplayed(selector, 500)) {
          return selector;
        }
      }
      await this.driver.pause(300);
    }

    return null;
  }

  /**
   * @param {number} [timeout]
   */
  async waitForDismissed(timeout = 20000) {
    await this.driver.pause(2000);

    const loader = await this.$(this.elements.loader);
    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // переход без лоадера
    }

    await this.driver.pause(2000);
  }
}
