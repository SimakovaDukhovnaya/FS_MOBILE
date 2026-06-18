import { tapCoordinateSets } from '../../config/tap-coordinates.js';
import { tapAtPixel } from '../../helpers/gestures.js';
import { ratioPoints } from '../../helpers/tap-fallbacks.js';
import { uiPause } from '../../helpers/visual.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Экран «Выбор номера» с карточки отеля (тарифы, жёлтая CTA «Выбор перелёта»).
 */
export class HotelRoomSelectScreen extends BaseScreen {
  get elements() {
    return {
      backButton: '~arrowBack',
      title: [
        'android=new UiSelector().textContains("Выбор номера")',
        'android=new UiSelector().textContains("Выберите номер")',
      ],
      flightSelectCta: [
        'android=new UiSelector().text("Выбор перелёта")',
        'android=new UiSelector().textContains("Выбор перел")',
      ],
    };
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
   * @returns {Promise<boolean>}
   */
  async hasFlightSelectCta() {
    return (await this._anyDisplayed(this.elements.flightSelectCta, 1500)) !== null;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isOpened() {
    if (await this._isFlightSelectScreen()) {
      return false;
    }

    if (await this.hasFlightSelectCta()) {
      return true;
    }

    for (const selector of this.elements.title) {
      if (await this.isDisplayed(selector, 1500)) {
        return true;
      }
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    return source.includes('выбор номера') || source.includes('выберите номер');
  }

  /**
   * Уже на шаге «Выберите перелёт», не на «Выбор номера» с CTA.
   *
   * @returns {Promise<boolean>}
   */
  async _isFlightSelectScreen() {
    const source = (await this.driver.getPageSource()).toLowerCase();

    if (source.includes('выберите перел') || source.includes('проверяем наличие')) {
      return true;
    }

    if (source.includes('перейти к данным турист')) {
      return true;
    }

    return false;
  }

  /**
   * @param {number} [timeout]
   */
  async waitForOpened(timeout = 30000) {
    await this.driver.waitUntil(async () => this.isOpened(), {
      timeout,
      interval: 500,
      timeoutMsg: 'Экран «Выбор номера» не открылся',
    });

    console.log('[hotelRoomSelect] экран «Выбор номера» открыт');
  }

  /**
   * Жёлтая sticky-кнопка «Выбор перелёта» — самый низ экрана, не таб в прогресс-баре.
   *
   * @param {number} [minYRatio]
   * @returns {Promise<import('webdriverio').ChainablePromiseElement | null>}
   */
  async _findFlightSelectStickyButton(minYRatio = 0.82) {
    const { height } = await this.driver.getWindowRect();
    const minY = Math.round(height * minYRatio);
    const queries = [
      'android=new UiSelector().text("Выбор перелёта")',
      'android=new UiSelector().textContains("Выбор перел")',
    ];

    /** @type {{ element: import('webdriverio').ChainablePromiseElement, y: number } | null} */
    let best = null;

    for (const query of queries) {
      const candidates = await this.driver.$$(query);

      for (const element of candidates) {
        if (!(await element.isDisplayed().catch(() => false))) {
          continue;
        }

        const text = ((await element.getText().catch(() => '')) || '').toLowerCase();
        if (!text.includes('выбор перел')) {
          continue;
        }

        const location = await element.getLocation();
        if (location.y < minY) {
          continue;
        }

        if (!best || location.y > best.y) {
          best = { element, y: location.y };
        }
      }
    }

    return best?.element ?? null;
  }

  /**
   * @param {number} x
   * @param {number} y
   * @returns {Promise<string | null>}
   */
  async _tapCoordsAndWaitFlightScreen(x, y) {
    const { FlightSelectScreen } = await import('./flight-select.screen.js');
    const flightSelect = new FlightSelectScreen();

    await tapAtPixel(this.driver, x, y);

    try {
      await this.driver.waitUntil(async () => flightSelect.isFlightScreen(), {
        timeout: 120000,
        interval: 1500,
        timeoutMsg: 'После «Выбор перелёта» не открылся экран «Выберите перелёт»',
      });
      console.log(`[hotelRoomSelect] «Выбор перелёта» @(${x},${y})`);
      return `tap@(${x},${y})`;
    } catch {
      return null;
    }
  }

  /**
   * @param {import('webdriverio').ChainablePromiseElement} element
   * @returns {Promise<string | null>}
   */
  async _tapElementCenterIfFlightScreen(element) {
    const location = await element.getLocation();
    const size = await element.getSize();
    const x = location.x + Math.round(size.width / 2);
    const y = location.y + Math.round(size.height / 2);

    return this._tapCoordsAndWaitFlightScreen(x, y);
  }

  /**
   * Жёлтая кнопка «Выбор перелёта» → загрузка → «Выберите перелёт».
   *
   * @returns {Promise<string>}
   */
  async tapFlightSelect() {
    await uiPause(this.driver, '«Выбор номера» — «Выбор перелёта»');

    const stickyButton = await this._findFlightSelectStickyButton(0.82);
    if (stickyButton) {
      const tap = await this._tapElementCenterIfFlightScreen(stickyButton);
      if (tap) {
        console.log(`[hotelRoomSelect] «Выбор перелёта» → экран перелёта (${tap})`);
        return tap;
      }
    }

    const points = await ratioPoints(
      this.driver,
      tapCoordinateSets.flightSelectFromRoomPackage.ratios,
    );

    for (const point of points) {
      const tap = await this._tapCoordsAndWaitFlightScreen(point.x, point.y);
      if (tap) {
        console.log(
          `[hotelRoomSelect] «Выбор перелёта» @(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`,
        );
        console.log(`[hotelRoomSelect] «Выбор перелёта» → экран перелёта (${tap})`);
        return tap;
      }

      console.log(`[hotelRoomSelect] @(${point.x},${point.y}) — экран перелёта не открылся`);
    }

    throw new Error('Кнопка «Выбор перелёта» не нажата — экран перелёта не открылся');
  }

  /**
   * @returns {Promise<string>}
   */
  async tapBack() {
    if (await this.isDisplayed(this.elements.backButton, 3000)) {
      await this.click(this.elements.backButton);
      return this.elements.backButton;
    }

    await this.driver.pressKeyCode(4);
    return 'keyBack';
  }
}
