import { tapAtRatio } from '../../helpers/gestures.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Экран «Профиль» (неавторизованный пользователь).
 */
export class ProfileScreen extends BaseScreen {
  /** «Войти в профиль» — центр экрана */
  loginButtonRatio = { x: 0.5, y: 0.45 };

  get elements() {
    return {
      loginButton: '~buttom_Войти в профиль',
      loginByText: 'android=new UiSelector().text("Войти в профиль")',
      loginByTextContains: 'android=new UiSelector().textContains("Войти")',
      editProfileButton: '~editProfileButton',
      logoutButton: '~logoutButton',
    };
  }

  /**
   * @param {number} [timeout]
   */
  async waitForLoaded(timeout = 15000) {
    await this.waitForAnyDisplayed(
      [
        this.elements.loginButton,
        this.elements.loginByText,
        this.elements.editProfileButton,
      ],
      timeout
    );
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isLoaded() {
    return (
      (await this.isDisplayed(this.elements.loginButton, 2000)) ||
      (await this.isDisplayed(this.elements.loginByText, 2000)) ||
      (await this.isDisplayed(this.elements.editProfileButton, 2000))
    );
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isGuestProfile() {
    return (
      (await this.isDisplayed(this.elements.loginButton, 2000)) ||
      (await this.isDisplayed(this.elements.loginByText, 2000))
    );
  }

  /**
   * @returns {Promise<string>}
   */
  async tapLoginToProfile() {
    const selector = await this.clickFirstAvailable(
      [
        this.elements.loginButton,
        this.elements.loginByText,
        this.elements.loginByTextContains,
      ],
      10000
    );
    await this.driver.pause(1500);
    console.log(`[profile] «Войти в профиль»: ${selector}`);
    return selector;
  }

  /**
   * Fallback, если accessibility id не сработал.
   * @returns {Promise<string>}
   */
  async tapLoginToProfileByCoords() {
    const point = await tapAtRatio(this.driver, this.loginButtonRatio);
    await this.driver.pause(1500);
    return `tap@(${point.x},${point.y})`;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isAuthorized() {
    return this.isDisplayed(this.elements.editProfileButton, 5000);
  }

  /**
   * @param {number} [timeout]
   */
  async waitForAuthorized(timeout = 30000) {
    await this.driver.waitUntil(
      async () => this.isAuthorized(),
      {
        timeout,
        interval: 500,
        timeoutMsg: 'Профиль не перешёл в авторизованное состояние (~editProfileButton)',
      }
    );
  }
}
