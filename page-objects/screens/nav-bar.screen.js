import { tapAtRatio } from '../../helpers/gestures.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Нижняя навигация: Поиск, Избранное, Поездки, Поддержка, Профиль.
 */
export class NavBarScreen extends BaseScreen {
  /** Профиль — крайний правый таб */
  profileTabRatio = { x: 0.9, y: 0.955 };

  /** Поиск — крайний левый таб */
  searchTabRatio = { x: 0.1, y: 0.955 };

  /** Поддержка — 4-й таб слева */
  supportTabRatio = { x: 0.7, y: 0.955 };

  get elements() {
    return {
      profileTab: '~navBar_Профиль',
      profileByText: 'android=new UiSelector().text("Профиль")',
      searchTab: '~navBar_Поиск',
      searchByText: 'android=new UiSelector().text("Поиск")',
      supportByText: 'android=new UiSelector().text("Поддержка")',
    };
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isSupportScreen() {
    if (!(await this.isDisplayed(this.elements.supportByText, 1500))) {
      return false;
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    return !source.includes('заезд') && !source.includes('выезд') && !source.includes('hotelcard');
  }

  /**
   * @returns {Promise<string>}
   */
  async ensureSearchTab() {
    if (await this.isSupportScreen()) {
      console.warn('[navBar] обнаружен экран «Поддержка» — возвращаемся на «Поиск»');
    }

    return this.openSearch();
  }

  /**
   * @returns {Promise<string>}
   */
  async openProfile() {
    const selector = await this._findByText(
      [this.elements.profileTab, this.elements.profileByText],
      5000
    );

    if (selector) {
      await this.click(selector);
      await this.driver.pause(1500);
      console.log(`[navBar] профиль: ${selector}`);
      return selector;
    }

    const point = await tapAtRatio(this.driver, this.profileTabRatio);
    await this.driver.pause(1500);
    console.log(`[navBar] профиль по координатам: (${point.x},${point.y})`);
    return `tap@(${point.x},${point.y})`;
  }

  /**
   * @returns {Promise<string>}
   */
  async openSearch() {
    const selector = await this._findByText(
      [this.elements.searchTab, 'android=new UiSelector().text("Поиск")'],
      5000
    );

    if (selector) {
      await this.click(selector);
      await this.driver.pause(1500);
      console.log(`[navBar] поиск: ${selector}`);
      return selector;
    }

    const point = await tapAtRatio(this.driver, this.searchTabRatio);
    await this.driver.pause(1500);
    console.log(`[navBar] поиск по координатам: (${point.x},${point.y})`);
    return `tap@(${point.x},${point.y})`;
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
        if (await this.isDisplayed(selector, 500)) {
          return selector;
        }
      }
      await this.driver.pause(300);
    }

    return null;
  }
}
