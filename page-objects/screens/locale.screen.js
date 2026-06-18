import { tapCoordinateSets } from '../../config/tap-coordinates.js';
import { tapAtPixel } from '../../helpers/gestures.js';
import { ratioPoints } from '../../helpers/tap-fallbacks.js';
import { uiPause } from '../../helpers/visual.js';
import { BaseScreen } from '../base.screen.js';

const CONTINUE_LABEL = 'Продолжить';

/**
 * Экран выбора региона (Fun&Sun).
 *
 * RN не отдаёт тексты в UiAutomator — «Продолжить» жмём по координатам.
 * Успех = экран локали закрылся (виден онбординг или главный экран).
 */
export class LocaleScreen extends BaseScreen {
  get elements() {
    return {
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
      continueButton: `android=new UiSelector().text("${CONTINUE_LABEL}")`,
      continueButtonContains: `android=new UiSelector().textContains("${CONTINUE_LABEL}")`,
    };
  }

  /**
   * @param {number} [timeout]
   */
  async waitForReady(timeout = 90000) {
    if (await this.isDismissed()) {
      console.log('[locale] экран локали уже пройден');
      return;
    }

    const loader = await this.$(this.elements.loader);

    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // лоадер мог не появиться
    }

    await this.driver.pause(3000);
    console.log('[locale] готов к тапу «Продолжить»');
  }

  /** @deprecated используйте waitForReady */
  async waitForLoaded(timeout = 90000) {
    return this.waitForReady(timeout);
  }

  /**
   * Экран локали закрыт — виден онбординг или главный экран.
   *
   * @returns {Promise<boolean>}
   */
  async isDismissed() {
    const { OnboardingScreen } = await import('./onboarding.screen.js');
    const onboarding = new OnboardingScreen();

    if (await onboarding.isStartVisible()) {
      return true;
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    if (source.includes('начать')) {
      return true;
    }

    const { HomeScreen } = await import('./home.screen.js');
    const home = new HomeScreen();

    if (await home.isLoaded({ strict: true })) {
      return true;
    }

    if (source.includes('найти тур') || source.includes('куда летим')) {
      return true;
    }

    return false;
  }

  /**
   * @param {number} [timeout]
   * @returns {Promise<string>}
   */
  async tapContinue(timeout = 15000) {
    if (await this.isDismissed()) {
      console.log('[locale] «Продолжить» — экран локали уже пройден');
      return 'already-dismissed';
    }

    await uiPause(this.driver, 'экран локали — «Продолжить»');

    const textSelector = await this._findContinueByText(timeout);
    if (textSelector) {
      await this.click(textSelector);
      await this._waitDismissedAfterTap('текст');
      return textSelector;
    }

    const points = await ratioPoints(this.driver, tapCoordinateSets.localeContinue.ratios);

    for (const point of points) {
      await tapAtPixel(this.driver, point.x, point.y);
      console.log(`[locale] тап «Продолжить» @(${point.x},${point.y})`);

      try {
        await this._waitDismissedAfterTap(`@(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`);
        return `tap@(${point.x},${point.y})`;
      } catch {
        console.log(`[locale] @(${point.x},${point.y}) — экран локали не закрылся, следующая точка`);
      }
    }

    throw new Error('Не удалось нажать «Продолжить» — экран локали не закрылся');
  }

  /**
   * @param {string} note
   */
  async _waitDismissedAfterTap(note) {
    await this.driver.waitUntil(async () => this.isDismissed(), {
      timeout: 15000,
      interval: 500,
      timeoutMsg: 'Экран локали не закрылся после «Продолжить»',
    });
    console.log(`[locale] «Продолжить» ${note} — экран локали закрыт`);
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
   * @param {number} [timeout]
   */
  async waitForDismissed(timeout = 20000) {
    if (await this.isDismissed()) {
      console.log('[locale] переход после «Продолжить» завершён');
      return;
    }

    await this.driver.waitUntil(async () => this.isDismissed(), {
      timeout,
      interval: 500,
      timeoutMsg: 'Экран локали не закрылся после «Продолжить»',
    });

    const loader = await this.$(this.elements.loader);
    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // переход без лоадера
    }

    await this.driver.pause(1500);
    console.log('[locale] переход после «Продолжить» завершён');
  }
}
