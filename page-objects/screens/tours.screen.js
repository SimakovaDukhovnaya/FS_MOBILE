import { tapAtRatio } from '../../helpers/gestures.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Экран поиска туров (таб «Туры»).
 */
export class ToursScreen extends BaseScreen {
  /** Поле даты вылета (левая часть строки «22 июн | 7 ночей») */
  dateInputRatio = { x: 0.28, y: 0.4 };

  /** Поле пассажиров (правая часть строки «… | 2 взр») */
  passengersInputRatio = { x: 0.78, y: 0.4 };

  /** Кнопка «Найти» внизу формы поиска */
  findButtonRatio = { x: 0.5, y: 0.88 };

  get elements() {
    return {
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
      toursTab: 'android=new UiSelector().text("Туры")',
      dateInput: 'android=new UiSelector().textContains("июн")',
      dateInputGeneric: 'android=new UiSelector().textMatches(".*(янв|фев|мар|апр|май|июн|июл|авг|сен|окт|ноя|дек).*")',
      whoTravelsView: '~whoTravelsView',
      whoTravelsAdults: '~whoTravelsAdults',
      whoTravelsChilds: '~whoTravelsChilds',
      whoTravelsByText: 'android=new UiSelector().textContains("взр")',
      childrenByText: 'android=new UiSelector().textContains("реб")',
      findTours: '~findTours',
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

    await this.driver.pause(1500);
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isLoaded() {
    if (await this.isDisplayed(this.elements.toursTab, 3000)) {
      return true;
    }

    const packageName = await this.driver.getCurrentPackage();
    return packageName === (process.env.APP_PACKAGE || 'com.tui.fstravel');
  }

  /**
   * Открывает календарь — тап по полю даты.
   * @returns {Promise<string>}
   */
  async openCalendar() {
    const textSelector = await this._findByText(
      [this.elements.dateInputGeneric, this.elements.dateInput],
      5000
    );

    if (textSelector) {
      await this.click(textSelector);
      await this.driver.pause(1500);
      return textSelector;
    }

    const point = await tapAtRatio(this.driver, this.dateInputRatio);
    await this.driver.pause(1500);
    return `tap@(${point.x},${point.y})`;
  }

  /**
   * @param {string} monthShort янв, фев, … окт
   * @returns {Promise<boolean>}
   */
  async hasDateWithMonth(monthShort) {
    const selector = `android=new UiSelector().textContains("${monthShort}")`;
    return this.isDisplayed(selector, 3000);
  }

  /**
   * Форма поиска на табе «Туры»: видны поля даты, ночей и туристов.
   * @returns {Promise<boolean>}
   */
  async isSearchFormVisible() {
    const hasDate = await this.isDisplayed(this.elements.dateInputGeneric, 3000);
    const hasPassengers =
      (await this.isDisplayed(this.elements.whoTravelsView, 2000)) ||
      (await this.isDisplayed(this.elements.whoTravelsAdults, 2000)) ||
      (await this.isDisplayed(this.elements.whoTravelsByText, 2000));

    return hasDate && hasPassengers;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async hasChildrenInPassengersField() {
    return (
      (await this.isDisplayed(this.elements.whoTravelsChilds, 2000)) ||
      (await this.isDisplayed(this.elements.childrenByText, 2000))
    );
  }

  /**
   * Открывает модалку пассажиров — тап по «2 взр».
   * @returns {Promise<string>}
   */
  async openPassengers() {
    const selector = await this._findByText(
      [this.elements.whoTravelsView, this.elements.whoTravelsAdults, this.elements.whoTravelsByText],
      5000
    );

    if (selector) {
      await this.click(selector);
      await this.driver.pause(1500);
      return selector;
    }

    const point = await tapAtRatio(this.driver, this.passengersInputRatio);
    await this.driver.pause(1500);
    return `tap@(${point.x},${point.y})`;
  }

  /**
   * «Найти» на форме поиска (дата, ночи, туристы) — переход на выдачу.
   * @returns {Promise<string>}
   */
  async tapFind() {
    try {
      const selector = await this.clickFirstAvailable(
        [this.elements.findTours, this.elements.findByText],
        8000
      );
      await this.driver.pause(1500);
      console.log(`[tours] нажали «Найти»: ${selector}`);
      return selector;
    } catch {
      const point = await tapAtRatio(this.driver, this.findButtonRatio);
      await this.driver.pause(1500);
      console.log(`[tours] «Найти» по координатам: (${point.x},${point.y})`);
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
      await this.driver.pause(300);
    }

    return null;
  }
}
