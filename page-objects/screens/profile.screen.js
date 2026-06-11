import { tapAtRatio } from '../../helpers/gestures.js';
import { tapBottomTab } from '../../helpers/navigation.js';
import { waitForRnPaint, waitForTextInPage } from '../../helpers/rn.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Вкладка «Профиль» и вход в аккаунт.
 */
export class ProfileScreen extends BaseScreen {
  /** Кнопка «Войти» на экране профиля (1080x2400, empiric) */
  loginButtonRatio = { x: 0.5, y: 0.42 };

  get elements() {
    return {
      profileTab: 'android=new UiSelector().text("Профиль")',
      loginEntry: [
        'android=new UiSelector().text("Войти")',
        'android=new UiSelector().textContains("Войти в")',
        'android=new UiSelector().textContains("Войти в аккаунт")',
        'android=new UiSelector().textContains("Авториз")',
      ],
      loggedInMarkers: [
        'android=new UiSelector().text("Выйти")',
        'android=new UiSelector().textContains("Выйти из")',
        'android=new UiSelector().textContains("Личные данные")',
        'android=new UiSelector().textContains("Мои заказы")',
      ],
    };
  }

  /**
   * @returns {Promise<string>}
   */
  async openTab() {
    const textSelector = await this._findAnyDisplayed([this.elements.profileTab], 2000);
    if (textSelector) {
      await this.click(textSelector);
    } else {
      const point = await tapBottomTab(this.driver, 'profile');
      await waitForRnPaint(this.driver, 1500);
      return `tap@(${point.x},${point.y})`;
    }

    await waitForRnPaint(this.driver, 1500);
    return textSelector;
  }

  /**
   * RN: тексты часто только в page source.
   * @returns {Promise<boolean>}
   */
  async isLoggedIn() {
    const email = process.env.LOGIN_EMAIL?.trim();
    const loggedInTexts = ['Выйти', 'Личные данные', 'Мои заказы', 'yandex'];
    if (email) {
      loggedInTexts.push(email.split('@')[0]);
    }

    for (const text of loggedInTexts) {
      if (await waitForTextInPage(this.driver, text, 1200)) {
        return true;
      }
    }

    for (const selector of this.elements.loggedInMarkers) {
      if (await this.isDisplayed(selector, 800)) {
        return true;
      }
    }

    const loginTexts = ['Войти в аккаунт', 'Войти в', 'Войти'];
    for (const text of loginTexts) {
      if (await waitForTextInPage(this.driver, text, 800)) {
        return false;
      }
    }

    for (const selector of this.elements.loginEntry) {
      if (await this.isDisplayed(selector, 800)) {
        return false;
      }
    }

    return false;
  }

  /**
   * @returns {Promise<boolean>} true — открыли экран входа
   */
  async openLoginIfNeeded() {
    if (await this.isLoggedIn()) {
      return false;
    }

    const loginSelector = await this._findAnyDisplayed(this.elements.loginEntry, 2000);
    if (loginSelector) {
      await this.click(loginSelector);
      await waitForRnPaint(this.driver, 1000);
      return true;
    }

    await tapAtRatio(this.driver, this.loginButtonRatio);
    await waitForRnPaint(this.driver, 1500);
    return true;
  }

  /**
   * @param {string[]} selectors
   * @param {number} timeout
   * @returns {Promise<string | null>}
   */
  async _findAnyDisplayed(selectors, timeout) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
      for (const selector of selectors) {
        if (await this.isDisplayed(selector, 400)) {
          return selector;
        }
      }
      await this.driver.pause(200);
    }

    return null;
  }
}
