import { tapAtRatio } from '../../helpers/gestures.js';
import { waitForRnPaint } from '../../helpers/rn.js';
import { BaseScreen } from '../base.screen.js';

const CONTINUE_LABEL = 'Продолжить';

/**
 * Онбординг (экран локали и следующие «Продолжить»).
 *
 * В APK тексты не попадают в accessibility tree — тап по координатам.
 */
export class LocaleScreen extends BaseScreen {
  /** Центр жёлтой кнопки «Продолжить» (1080x2400, empiric) */
  continueButtonRatio = { x: 0.5, y: 0.92 };

  get elements() {
    return {
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
      continueButton: `android=new UiSelector().text("${CONTINUE_LABEL}")`,
      continueButtonContains: `android=new UiSelector().textContains("${CONTINUE_LABEL}")`,
      homeMarkers: [
        'android=new UiSelector().textContains("Куда отправимся")',
        'android=new UiSelector().text("Поиск")',
        'android=new UiSelector().textContains("Подберем тур")',
        'android=new UiSelector().textContains("Подберём тур")',
      ],
    };
  }

  /**
   * Ждём окончания сплэша и отрисовки RN.
   * @param {number} [timeout]
   */
  async waitForLoaded(timeout = 90000) {
    const loader = await this.$(this.elements.loader);

    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // лоадер мог не появиться
    }

    await waitForRnPaint(this.driver, 3000);
  }

  /**
   * Несколько экранов онбординга — жмём «Продолжить» до главного или max тапов.
   * @param {number} [maxTaps]
   */
  async completeOnboarding(maxTaps = 4) {
    for (let i = 0; i < maxTaps; i += 1) {
      if (await this._isMainAppVisible(2000)) {
        return;
      }

      await this.tapContinue(2000);
      await this.waitForDismissed(15000);

      if (await this._isMainAppVisible(3000)) {
        return;
      }

      await waitForRnPaint(this.driver, 1500);
    }
  }

  /**
   * @param {number} [timeout]
   */
  async tapContinue(timeout = 15000) {
    const textSelector = await this._findContinueByText(Math.min(timeout, 3000));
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
    const deadline = Date.now() + timeout;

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

    await waitForRnPaint(this.driver, 1500);
  }

  /**
   * @param {number} timeout
   * @returns {Promise<boolean>}
   */
  async _isMainAppVisible(timeout) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
      for (const selector of this.elements.homeMarkers) {
        if (await this.isDisplayed(selector, 500)) {
          return true;
        }
      }
      await this.driver.pause(300);
    }

    return false;
  }
}
