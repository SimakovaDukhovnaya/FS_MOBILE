import { tapAtPixel } from '../../helpers/gestures.js';
import { tapCoordinateSets } from '../../config/tap-coordinates.js';
import { ratioPoints } from '../../helpers/tap-fallbacks.js';
import { idlePause, uiPause } from '../../helpers/visual.js';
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
  async isProceedVisible() {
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

    await this.driver.waitUntil(async () => this.isProceedVisible(), {
      timeout,
      interval: 2000,
      timeoutMsg:
        'Экран «Выберите перелёт» не загрузился — кнопка «Перейти к данным туристов» не появилась',
    });

    await idlePause(this.driver, 1500);
    console.log('[flightSelect] экран перелёта загружен');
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
   * @returns {Promise<string>}
   */
  async tapProceedToTouristData() {
    if (!(await this.isFlightScreenReady())) {
      await this.waitForLoaded(180000);
    } else {
      await idlePause(this.driver, 1500);
    }

    await uiPause(this.driver, '«Перейти к данным туристов»');

    const selector = await this._anyDisplayed(this.elements.proceedButton, 8000);
    if (selector) {
      await this.click(selector);
      console.log(`[flightSelect] тап «Перейти к данным туристов»: ${selector}`);
      return selector;
    }

    for (const point of await ratioPoints(this.driver, this.proceedButtonRatios)) {
      await tapAtPixel(this.driver, point.x, point.y);
      await idlePause(this.driver, 2000);

      const { AuthScreen } = await import('./auth.screen.js');
      const { TouristDataScreen } = await import('./tourist-data.screen.js');
      const auth = new AuthScreen();
      const touristData = new TouristDataScreen();

      if ((await auth.isLoginModalVisible()) || (await touristData.isOnTouristDataForm())) {
        console.log(
          `[flightSelect] «Перейти к данным туристов» @(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`,
        );
        return `tap@(${point.x},${point.y})`;
      }
    }

    throw new Error('Кнопка «Перейти к данным туристов» не найдена');
  }
}
