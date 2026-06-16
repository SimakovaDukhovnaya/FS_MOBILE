import { tapAtRatio } from '../../helpers/gestures.js';
import { idlePause } from '../../helpers/visual.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Экран поиска отелей (таб «Отели»).
 */
export class HotelsScreen extends BaseScreen {
  /** Поле диапазона дат hotel-only (заезд — выезд) */
  dateInputRatio = { x: 0.5, y: 0.4 };
  guestsInputRatio = { x: 0.78, y: 0.4 };
  findButtonRatio = { x: 0.5, y: 0.88 };

  get elements() {
    return {
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
      hotelsTab: 'android=new UiSelector().text("Отели")',
      dateRangeField: [
        'android=new UiSelector().textContains("Заезд")',
        'android=new UiSelector().textContains("Выезд")',
        '~hotelDateRange',
        '~hotelDates',
      ],
      dateInputGeneric: 'android=new UiSelector().textMatches(".*(янв|фев|мар|апр|май|июн|июл|авг|сен|окт|ноя|дек).*")',
      whoTravelsView: '~whoTravelsView',
      whoTravelsAdults: '~whoTravelsAdults',
      whoTravelsByText: 'android=new UiSelector().textContains("взр")',
      childrenByText: 'android=new UiSelector().textContains("реб")',
      findHotels: '~findHotels',
      findByText: 'android=new UiSelector().text("Найти")',
    };
  }

  /**
   * @param {number} [timeout]
   */
  async waitForLoaded(timeout = 20000) {
    const loader = await this.$(this.elements.loader);
    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // без лоадера
    }

    await idlePause(this.driver,1500);
  }

  /** @returns {Promise<boolean>} */
  async isLoaded() {
    if (await this.isDisplayed(this.elements.hotelsTab, 3000)) {
      return true;
    }

    const packageName = await this.driver.getCurrentPackage();
    return packageName === (process.env.APP_PACKAGE || 'com.tui.fstravel');
  }

  /** Открывает hotel-only календарь диапазона (не туровый «Когда?»). */
  async openCalendar() {
    const rangeSelector = await this._findByText(this.elements.dateRangeField, 5000);

    if (rangeSelector) {
      await this.click(rangeSelector);
      await idlePause(this.driver,1500);
      return rangeSelector;
    }

    const textSelector = await this._findByText([this.elements.dateInputGeneric], 5000);

    if (textSelector) {
      await this.click(textSelector);
      await idlePause(this.driver,1500);
      return textSelector;
    }

    const point = await tapAtRatio(this.driver, this.dateInputRatio);
    await idlePause(this.driver,1500);
    return `tap@(${point.x},${point.y})`;
  }

  /** @param {string} monthShort */
  async hasDateWithMonth(monthShort) {
    const selector = `android=new UiSelector().textContains("${monthShort}")`;
    return this.isDisplayed(selector, 3000);
  }

  /** @returns {Promise<string>} */
  async openGuests() {
    const selector = await this._findByText(
      [this.elements.whoTravelsView, this.elements.whoTravelsAdults, this.elements.whoTravelsByText],
      5000
    );

    if (selector) {
      await this.click(selector);
      await idlePause(this.driver,1500);
      return selector;
    }

    const point = await tapAtRatio(this.driver, this.guestsInputRatio);
    await idlePause(this.driver,1500);
    return `tap@(${point.x},${point.y})`;
  }

  /** @returns {Promise<string>} */
  async tapFind() {
    try {
      const selector = await this.clickFirstAvailable(
        [this.elements.findHotels, this.elements.findByText],
        8000
      );
      await idlePause(this.driver,1500);
      console.log(`[hotels] нажали «Найти»: ${selector}`);
      return selector;
    } catch {
      const point = await tapAtRatio(this.driver, this.findButtonRatio);
      await idlePause(this.driver,1500);
      console.log(`[hotels] «Найти» по координатам: (${point.x},${point.y})`);
      return `tap@(${point.x},${point.y})`;
    }
  }

  /**
   * @param {string[]} selectors
   * @param {number} timeout
   * @returns {Promise<string | null>}
   */
  async _findByText(selectors, timeout) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
      for (const selector of selectors) {
        if (!selector) {
          continue;
        }
        if (await this.isDisplayed(selector, 500)) {
          return selector;
        }
      }
      await idlePause(this.driver,300);
    }

    return null;
  }
}
