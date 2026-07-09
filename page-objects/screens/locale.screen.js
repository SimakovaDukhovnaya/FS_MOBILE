import { tapCoordinateSets } from '../../config/tap-coordinates.js';
import { tapAtPixel } from '../../helpers/gestures.js';
import { ratioPoints } from '../../helpers/tap-fallbacks.js';
import { uiPause } from '../../helpers/visual.js';
import { BaseScreen } from '../base.screen.js';

/** Отступ sticky-кнопки от нижнего края окна (px). */
const BOTTOM_STICKY_OFFSETS = [56, 72, 96, 120, 140, 168];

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
  async waitForReady(timeout = 120000) {
    if (await this.isDismissed()) {
      console.log('[locale] экран локали уже пройден');
      return;
    }

    await this._waitUntilInteractable(timeout);

    if (await this.isDismissed()) {
      console.log('[locale] экран локали уже пройден (после ожидания загрузки)');
      return;
    }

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
   * Ждём, пока лоадер исчезнет или экран локали уже пройден. При зависании — один перезапуск app.
   *
   * @param {number} timeout
   */
  async _waitUntilInteractable(timeout) {
    const loader = await this.$(this.elements.loader);
    let restarted = false;
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
      if (await this.isDismissed()) {
        return;
      }

      if (!(await loader.isDisplayed().catch(() => false))) {
        return;
      }

      if (!restarted && Date.now() > deadline - timeout / 2) {
        restarted = true;
        await this._restartApp();
        await this.driver.pause(3000);
        continue;
      }

      await this.driver.pause(500);
    }

    if (await loader.isDisplayed().catch(() => false)) {
      const hint = await this._pageSourceHint();
      throw new Error(`Приложение зависло на лоадере (hint: ${hint})`);
    }
  }

  async _restartApp() {
    const packageName = process.env.APP_PACKAGE || 'com.tui.fstravel';
    console.log(`[locale] лоадер завис — перезапуск ${packageName}`);
    await this.driver.terminateApp(packageName);
    await this.driver.activateApp(packageName);
  }

  /**
   * @returns {Promise<Array<{ x: number, y: number, note?: string }>>}
   */
  async _continueTapPoints() {
    const { width, height } = await this.driver.getWindowRect();
    const ratioBased = await ratioPoints(this.driver, tapCoordinateSets.localeContinue.ratios);
    const bottomBased = BOTTOM_STICKY_OFFSETS.map((offset) => ({
      x: Math.round(width * 0.5),
      y: height - offset,
      note: `${offset}px от низа (h=${height})`,
    }));

    /** @type {Map<string, { x: number, y: number, note?: string }>} */
    const unique = new Map();

    for (const point of [...ratioBased, ...bottomBased]) {
      unique.set(`${point.x},${point.y}`, point);
    }

    return [...unique.values()];
  }

  /**
   * @returns {Promise<string>}
   */
  async _pageSourceHint() {
    try {
      const source = (await this.driver.getPageSource()).toLowerCase();
      const hints = [];

      if (source.includes('progressbar')) {
        hints.push('loader');
      }
      if (source.includes('начать')) {
        hints.push('onboarding');
      }
      if (source.includes('найти тур') || source.includes('куда летим')) {
        hints.push('home');
      }

      return hints.length ? hints.join(',') : 'rn-empty';
    } catch {
      return 'unavailable';
    }
  }

  /**
   * @param {number} x
   * @param {number} y
   */
  async _adbTap(x, y) {
    await this.driver.execute('mobile: shell', {
      command: 'input',
      args: ['tap', String(x), String(y)],
    });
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

    await this._waitUntilInteractable(60000);

    if (await this.isDismissed()) {
      return 'already-dismissed';
    }

    await uiPause(this.driver, 'экран локали — «Продолжить»');

    const textSelector = await this._findContinueByText(timeout);
    if (textSelector) {
      await this.click(textSelector);
      await this._waitDismissedAfterTap('текст');
      return textSelector;
    }

    const points = await this._continueTapPoints();

    for (const point of points) {
      await tapAtPixel(this.driver, point.x, point.y);
      console.log(
        `[locale] тап «Продолжить» @(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`,
      );

      try {
        await this._waitDismissedAfterTap(`@(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`);
        return `tap@(${point.x},${point.y})`;
      } catch {
        console.log(`[locale] @(${point.x},${point.y}) — экран локали не закрылся, следующая точка`);
      }
    }

    for (const point of points.slice(0, 3)) {
      try {
        await this._adbTap(point.x, point.y);
        console.log(`[locale] adb tap «Продолжить» @(${point.x},${point.y})`);
        await this._waitDismissedAfterTap(`adb@(${point.x},${point.y})`);
        return `adb@(${point.x},${point.y})`;
      } catch {
        console.log(`[locale] adb @(${point.x},${point.y}) — экран локали не закрылся`);
      }
    }

    const hint = await this._pageSourceHint();
    throw new Error(`Не удалось нажать «Продолжить» — экран локали не закрылся (hint: ${hint})`);
  }

  /**
   * @param {string} note
   */
  async _waitDismissedAfterTap(note) {
    await this.driver.waitUntil(async () => this.isDismissed(), {
      timeout: 30000,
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
