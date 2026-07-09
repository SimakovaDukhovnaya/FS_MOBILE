import { tapAtPixel } from '../../helpers/gestures.js';
import { tapCoordinateSets } from '../../config/tap-coordinates.js';
import { ratioPoints } from '../../helpers/tap-fallbacks.js';
import { waitForState } from '../../helpers/wait-for-state.js';
import { uiPause } from '../../helpers/visual.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Экран «Выберите перелёт» после «Выбор перелёта» на шаге выбора номера.
 * Долго грузится — ждём заголовок «Выберите перелёт», затем кнопку «Перейти к данным туристов».
 */
export class FlightSelectScreen extends BaseScreen {
  proceedButtonRatios = tapCoordinateSets.flightProceedToTouristData.ratios;

  get elements() {
    return {
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
      proceedButton: [
        'android=new UiSelector().textContains("данным турист")',
        'android=new UiSelector().textContains("Данные туристов")',
        'android=new UiSelector().textContains("Перейти к данным")',
        'android=new UiSelector().textContains("К данным турист")',
      ],
      flightTitle: [
        'android=new UiSelector().textContains("Выберите перел")',
        'android=new UiSelector().textContains("Выбор перел")',
        'android=new UiSelector().textContains("перелёт")',
        'android=new UiSelector().textContains("перелет")',
      ],
      flightHeaderStrict: [
        'android=new UiSelector().textContains("Выберите перел")',
        'android=new UiSelector().textContains("Выберите перелет")',
      ],
      loadingTitle: [
        'android=new UiSelector().textContains("Проверяем наличие")',
        'android=new UiSelector().textContains("Проверяем")',
      ],
    };
  }

  /**
   * Экран «Выбор номера» с жёлтой CTA «Выбор перелёта» — ещё не «Выберите перелёт».
   *
   * @returns {Promise<boolean>}
   */
  async _isOnRoomSelectScreen() {
    const source = (await this.driver.getPageSource()).toLowerCase();

    if (source.includes('выберите перел') || source.includes('проверяем наличие')) {
      return false;
    }

    if (source.includes('перейти к данным турист')) {
      return false;
    }

    const { HotelRoomSelectScreen } = await import('./hotel-room-select.screen.js');
    const roomSelect = new HotelRoomSelectScreen();

    return await roomSelect.hasFlightSelectCta();
  }

  /**
   * Экран перелёта открыт (загрузка или заголовок «Выберите перелёт»).
   *
   * @returns {Promise<boolean>}
   */
  async isFlightScreen() {
    if (await this._isOnRoomSelectScreen()) {
      return false;
    }

    if (await this.isProceedVisible()) {
      return true;
    }

    for (const selector of this.elements.loadingTitle) {
      if (await this.isDisplayed(selector, 500)) {
        return true;
      }
    }

    for (const selector of this.elements.flightHeaderStrict) {
      if (await this.isDisplayed(selector, 500)) {
        return !(await this._isStillOnHotelCard());
      }
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    if (source.includes('выберите перел') || source.includes('проверяем наличие')) {
      return !(await this._isStillOnHotelCard());
    }

    return false;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async _isStillOnHotelCard() {
    const source = (await this.driver.getPageSource()).toLowerCase();
    return source.includes('выбрать номер') || source.includes('вот что нашли');
  }

  /**
   * @returns {Promise<boolean>}
   */
  async _isProceedInPageSource() {
    const source = (await this.driver.getPageSource()).toLowerCase();
    return source.includes('данным турист') || source.includes('перейти к данным');
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isProceedVisible() {
    const { TouristDataScreen } = await import('./tourist-data.screen.js');
    const touristData = new TouristDataScreen();

    if (await touristData.isDisplayed(touristData.elements.title, 800)) {
      return false;
    }

    return (await this._anyDisplayed(this.elements.proceedButton, 1500)) !== null;
  }

  /**
   * @param {string[]} selectors
   * @param {number} [timeout]
   * @returns {Promise<string | null>}
   */
  async _anyDisplayed(selectors, timeout = 2000) {
    for (const selector of selectors) {
      if (await this.isDisplayed(selector, timeout)) {
        return selector;
      }
    }

    return null;
  }

  /**
   * Ждём заголовок «Выберите перелёт» (ориентир готовности экрана).
   *
   * @param {number} [timeout]
   */
  async waitForHeader(timeout = 180000) {
    console.log('[flightSelect] ждём заголовок «Выберите перелёт»…');

    await this.driver.waitUntil(
      async () => {
        if (await this._isOnRoomSelectScreen()) {
          return false;
        }

        for (const selector of this.elements.flightHeaderStrict) {
          if (await this.isDisplayed(selector, 500)) {
            return true;
          }
        }

        for (const selector of this.elements.loadingTitle) {
          if (await this.isDisplayed(selector, 500)) {
            return true;
          }
        }

        const source = (await this.driver.getPageSource()).toLowerCase();
        return source.includes('выберите перел') || source.includes('проверяем наличие');
      },
      {
        timeout,
        interval: 2000,
        timeoutMsg: 'Экран «Выберите перелёт» не загрузился — заголовок не появился',
      },
    );

    console.log('[flightSelect] заголовок «Выберите перелёт» виден');
  }

  /**
   * Ждём окончания загрузки — заголовок и кнопка «Перейти к данным туристов».
   *
   * @param {number} [timeout]
   */
  async waitForLoaded(timeout = 180000) {
    const loader = await this.$(this.elements.loader);

    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout: Math.min(timeout, 120000) });
      }
    } catch {
      // лоадер мог не появиться
    }

    await this.waitForHeader(timeout);

    console.log('[flightSelect] ждём кнопку «Перейти к данным туристов»…');

    await this.driver.waitUntil(
      async () => (await this.isProceedVisible()) || (await this._isProceedInPageSource()),
      {
        timeout,
        interval: 1000,
        timeoutMsg:
          'Экран «Выберите перелёт» не загрузился — кнопка «Перейти к данным туристов» не появилась',
      },
    );

    console.log('[flightSelect] экран перелёта загружен — заголовок и proceed видны');
  }

  /**
   * Экран «Выберите перелёт» полностью загружен: заголовок и кнопка proceed.
   *
   * @returns {Promise<boolean>}
   */
  async isFlightScreenReady() {
    if (await this._isOnRoomSelectScreen()) {
      return false;
    }

    const hasHeader = (await this._anyDisplayed(this.elements.flightHeaderStrict, 1500)) !== null;
    const hasProceed = await this.isProceedVisible();

    return hasHeader && hasProceed;
  }

  /**
   * Proceed реально сработал — auth, «Данные туристов» или уход с экрана перелёта.
   *
   * @returns {Promise<boolean>}
   */
  async _confirmProceedSuccess() {
    const { AuthScreen } = await import('./auth.screen.js');
    const { TouristDataScreen } = await import('./tourist-data.screen.js');
    const auth = new AuthScreen();
    const touristData = new TouristDataScreen();

    if (await auth.isLoginModalVisible()) {
      return true;
    }

    if (await touristData.hasTouristDataScreenMarkers()) {
      return true;
    }

    if (!(await this.isFlightScreen())) {
      return true;
    }

    const proceedVisible = await this.isProceedVisible();
    if (proceedVisible) {
      return false;
    }

    const loader = await this.$(this.elements.loader);
    if (await loader.isDisplayed().catch(() => false)) {
      return true;
    }

    for (const selector of this.elements.loadingTitle) {
      if (await this.isDisplayed(selector, 500)) {
        return true;
      }
    }

    return false;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async _waitForProceedReaction() {
    try {
      await waitForState(this.driver, async () => this._confirmProceedSuccess(), {
        timeout: 30000,
        interval: 500,
        label: 'реакции на proceed (auth / «Данные туристов» / уход с перелёта)',
      });
      return await this._confirmProceedSuccess();
    } catch {
      return false;
    }
  }

  /**
   * @param {string} selector
   * @returns {Promise<boolean>}
   */
  async _tapProceedSelector(selector) {
    const element = await this.$(selector);
    await element.waitForDisplayed({ timeout: 8000 });

    try {
      await element.scrollIntoView();
    } catch {
      // элемент уже виден
    }

    await uiPause(this.driver, '«Перейти к данным туристов»');
    await element.click();

    const slowMo = (await import('../../helpers/visual.js')).getSlowMo();
    if (slowMo > 0) {
      await this.driver.pause(slowMo);
    }

    console.log(`[flightSelect] тап «Перейти к данным туристов»: ${selector}`);
    return this._waitForProceedReaction();
  }

  /**
   * @param {string} selector
   * @returns {Promise<boolean>}
   */
  async _tapProceedElementCenter(selector) {
    const element = await this.$(selector);
    await element.waitForDisplayed({ timeout: 8000 });

    const { x, y } = await element.getLocation();
    const { width, height } = await element.getSize();
    const centerX = Math.round(x + width / 2);
    const centerY = Math.round(y + height / 2);

    await tapAtPixel(this.driver, centerX, centerY);
    console.log(`[flightSelect] тап proceed центр элемента @(${centerX},${centerY})`);
    return this._waitForProceedReaction();
  }

  /**
   * Тап proceed + проверка результата. Возвращает null, если экран не изменился.
   *
   * @returns {Promise<string | null>}
   */
  async tapProceedToTouristData() {
    if (!(await this.isFlightScreenReady())) {
      await this.waitForLoaded(120000);
    }

    const selector = await this._anyDisplayed(this.elements.proceedButton, 8000);
    if (selector) {
      if (await this._tapProceedSelector(selector)) {
        return selector;
      }

      console.warn('[flightSelect] click по selector не сработал — центр элемента');
      if (await this._tapProceedElementCenter(selector)) {
        return `${selector}@center`;
      }
    }

    console.warn('[flightSelect] selector proceed не сработал — координаты');
    for (const point of await ratioPoints(this.driver, this.proceedButtonRatios)) {
      await tapAtPixel(this.driver, point.x, point.y);

      if (await this._waitForProceedReaction()) {
        console.log(
          `[flightSelect] «Перейти к данным туристов» @(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`,
        );
        return `tap@(${point.x},${point.y})`;
      }
    }

    console.warn('[flightSelect] proceed не изменил экран');
    return null;
  }
}
