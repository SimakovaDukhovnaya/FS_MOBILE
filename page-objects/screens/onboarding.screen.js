import { uiPause } from '../../helpers/visual.js';
import { BaseScreen } from '../base.screen.js';
import { HomeScreen } from './home.screen.js';

const START_LABEL = 'Начать';

/** Слайды карусели онбординга (не путать с тултип-туром на главном). */
const ONBOARDING_CAROUSEL_BUTTONS = ['Далее', 'Пропустить', 'Продолжить', 'Skip'];

/**
 * Онбординг после экрана локали.
 */
export class OnboardingScreen extends BaseScreen {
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
  async waitForReady(timeout = 30000) {
    const loader = await this.$(this.elements.loader);

    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // лоадер мог не появиться
    }

    await this.driver.pause(3000);
    console.log('[onboarding] готов к тапу «Начать»');
  }

  /** @deprecated используйте waitForReady */
  async waitForLoaded(timeout = 30000) {
    return this.waitForReady(timeout);
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isStartVisible() {
    if (await this._findAnyButton([START_LABEL], 800)) {
      return true;
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    return source.includes('начать');
  }

  /**
   * Обязательно нажимает «Начать», затем листает карусель до главного экрана.
   *
   * @returns {Promise<string>}
   */
  async completeOnboarding() {
    await uiPause(this.driver, 'онбординг — «Начать»');
    const startTap = await this._requireTapStart(20000);
    await this._dismissCarouselSlides(6);
    return startTap;
  }

  /**
   * @param {number} [timeout]
   * @returns {Promise<string>}
   */
  async tapStart(timeout = 15000) {
    return this.completeOnboarding();
  }

  /** @deprecated используйте completeOnboarding */
  async dismissIfVisible(maxSteps = 12) {
    return this.completeOnboarding();
  }

  /**
   * @param {number} timeout
   * @returns {Promise<string>}
   */
  async _requireTapStart(timeout) {
    const textSelector = await this._findAnyButton([START_LABEL], timeout);
    if (textSelector) {
      await this.click(textSelector);
      await this._waitPastStartScreen('текст');
      return textSelector;
    }

    const { tapAtPixel } = await import('../../helpers/gestures.js');
    const { ratioPoints } = await import('../../helpers/tap-fallbacks.js');
    const { tapCoordinateSets } = await import('../../config/tap-coordinates.js');
    const points = await ratioPoints(this.driver, tapCoordinateSets.onboardingStart.ratios);

    for (const point of points) {
      await tapAtPixel(this.driver, point.x, point.y);
      console.log(`[onboarding] тап «Начать» @(${point.x},${point.y})`);

      try {
        await this._waitPastStartScreen(`@(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`);
        return `tap@(${point.x},${point.y})`;
      } catch {
        console.log(`[onboarding] @(${point.x},${point.y}) — «Начать» не сработало, следующая точка`);
      }
    }

    throw new Error('Не удалось нажать «Начать» — экран не сменился');
  }

  /**
   * @param {string} note
   */
  async _waitPastStartScreen(note) {
    const home = new HomeScreen();

    await this.driver.waitUntil(
      async () => {
        if (await home.isLoaded({ strict: true })) {
          return true;
        }

        if (!(await this.isStartVisible())) {
          return true;
        }

        return false;
      },
      {
        timeout: 15000,
        interval: 500,
        timeoutMsg: 'Экран онбординга не сменился после «Начать»',
      },
    );

    console.log(`[onboarding] «Начать» ${note} — экран сменился`);
  }

  /**
   * @param {number} maxSteps
   */
  async _dismissCarouselSlides(maxSteps) {
    const home = new HomeScreen();

    for (let step = 0; step < maxSteps; step += 1) {
      if (await home.isLoaded({ strict: true })) {
        console.log('[onboarding] главный экран (strict) — карусель завершена');
        return;
      }

      if (await this.isStartVisible()) {
        console.log('[onboarding] снова виден «Начать» — ждём');
        await this.driver.pause(1000);
        continue;
      }

      const textSelector = await this._findAnyButton(ONBOARDING_CAROUSEL_BUTTONS, 500);
      if (textSelector) {
        await this.click(textSelector);
        console.log(`[onboarding] карусель: ${textSelector.slice(-30)}`);
        await this.driver.pause(800);
        continue;
      }

      break;
    }
  }

  /**
   * @param {string[]} labels
   * @param {number} timeout
   * @returns {Promise<string | null>}
   */
  async _findAnyButton(labels, timeout) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
      for (const label of labels) {
        for (const selector of [
          `android=new UiSelector().text("${label}")`,
          `android=new UiSelector().textContains("${label}")`,
        ]) {
          if (await this.isDisplayed(selector, 300)) {
            return selector;
          }
        }
      }

      await this.driver.pause(200);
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
    console.log('[onboarding] переход после «Начать» завершён');
  }
}
