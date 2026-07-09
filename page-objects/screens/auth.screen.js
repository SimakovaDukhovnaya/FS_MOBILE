import { tapAtRatio } from '../../helpers/gestures.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Модалка авторизации (email / пароль).
 */
export class AuthScreen extends BaseScreen {
  /** Жёлтая кнопка «Войти» в модалке (~центр нижней половины) */
  loginButtonRatio = { x: 0.5, y: 0.52 };

  get elements() {
    return {
      modal: '~authModal',
      emailInput: '~inputName_email',
      passwordInput: '~inputName_password',
      loginButton: '~loginButton',
      loginByText: 'android=new UiSelector().text("Войти")',
      loginByTextContains: 'android=new UiSelector().textContains("Войти")',
      registerButton: '~registrButton',
      forgotPassword: '~forgotPassword',
    };
  }

  /**
   * @param {number} [timeout]
   */
  async waitForLoaded(timeout = 15000) {
    await this.waitForAnyDisplayed(
      [this.elements.modal, this.elements.emailInput, this.elements.loginButton],
      timeout
    );
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isLoaded() {
    return (
      (await this.isDisplayed(this.elements.modal, 2000)) ||
      (await this.isDisplayed(this.elements.emailInput, 2000)) ||
      (await this.isDisplayed(this.elements.loginButton, 2000))
    );
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isLoginModalVisible() {
    return (
      (await this.isDisplayed(this.elements.loginButton, 1500)) ||
      (await this.isDisplayed(this.elements.loginByText, 1500)) ||
      (await this.isDisplayed(this.elements.emailInput, 1500))
    );
  }

  async hideKeyboardIfVisible() {
    try {
      if (await this.driver.isKeyboardShown()) {
        await this.driver.hideKeyboard();
        await this.driver.pause(400);
      }
    } catch {
      // Тап по заголовку модалки — безопаснее, чем Back (не закрывает sheet).
      await tapAtRatio(this.driver, { x: 0.5, y: 0.28 });
      await this.driver.pause(400);
    }
  }

  /**
   * @param {string} selector
   * @param {string} value
   * @param {{ secure?: boolean }} [options]
   */
  async _fillField(selector, value, options = {}) {
    const { secure = false } = options;
    await this.click(selector);
    const element = await this.$(selector);
    await element.clearValue();
    await element.setValue(value);

    await this.driver.waitUntil(
      async () => {
        if (!(await element.isDisplayed().catch(() => false))) {
          return false;
        }

        if (secure) {
          const text = await element.getText().catch(() => '');
          const attrText = await element.getAttribute('text').catch(() => '');
          return text.length > 0 || attrText.length > 0;
        }

        const text = await element.getText().catch(() => '');
        const current = text || (await element.getValue().catch(() => ''));
        return String(current).includes(value);
      },
      {
        timeout: 5000,
        interval: 300,
        timeoutMsg: secure
          ? 'Пароль не принят полем ввода'
          : `Текст «${value}» не отображается в поле после ввода`,
      },
    );
  }

  /**
   * @param {string} email
   */
  async fillEmail(email) {
    await this._fillField(this.elements.emailInput, email);
  }

  /**
   * @param {string} password
   */
  async fillPassword(password) {
    await this._fillField(this.elements.passwordInput, password, { secure: true });
    await this.hideKeyboardIfVisible();
  }

  /**
   * Один тап по «Войти» с fallback-селекторами.
   * @returns {Promise<string>}
   */
  async tapLoginOnce() {
    await this.hideKeyboardIfVisible();

    try {
      const selector = await this.clickFirstAvailable(
        [
          this.elements.loginButton,
          this.elements.loginByText,
          this.elements.loginByTextContains,
        ],
        8000
      );
      console.log(`[auth] «Войти»: ${selector}`);
      return selector;
    } catch {
      const point = await tapAtRatio(this.driver, this.loginButtonRatio);
      console.log(`[auth] «Войти» tap@(${point.x},${point.y})`);
      return `tap@(${point.x},${point.y})`;
    }
  }

  async tapLogin() {
    await this.tapLoginOnce();

    try {
      await this.driver.waitUntil(async () => !(await this.isLoginModalVisible()), {
        timeout: 15000,
        interval: 500,
      });
      return;
    } catch {
      // модалка ещё открыта
    }

    if (await this.isLoginModalVisible()) {
      console.log('[auth] модалка ещё открыта — повторный тап «Войти»');
      await this.tapLoginOnce();
      await this.driver.waitUntil(async () => !(await this.isLoginModalVisible()), {
        timeout: 15000,
        interval: 500,
        timeoutMsg: 'Модалка «Вход» не закрылась после «Войти»',
      });
    }
  }

  /**
   * @param {{ email: string, password: string }} credentials
   */
  async loginWithEmail({ email, password }) {
    await this.fillEmail(email);
    await this.fillPassword(password);
    await this.tapLogin();
  }
}
