import { tapAtRatio } from '../../helpers/gestures.js';
import { waitForRnPaint } from '../../helpers/rn.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Экран авторизации (email + пароль).
 */
export class LoginScreen extends BaseScreen {
  emailFieldRatio = { x: 0.5, y: 0.38 };
  passwordFieldRatio = { x: 0.5, y: 0.48 };
  submitButtonRatio = { x: 0.5, y: 0.62 };

  get elements() {
    return {
      emailTab: [
        'android=new UiSelector().textContains("Почта")',
        'android=new UiSelector().textContains("Email")',
        'android=new UiSelector().textContains("E-mail")',
      ],
      emailInput: 'android=new UiSelector().className("android.widget.EditText").instance(0)',
      passwordInput: 'android=new UiSelector().className("android.widget.EditText").instance(1)',
      submitButton: [
        'android=new UiSelector().text("Войти")',
        'android=new UiSelector().text("Вход")',
        'android=new UiSelector().textContains("Войти")',
      ],
    };
  }

  /**
   * @param {string} email
   * @param {string} password
   */
  async loginWithEmail(email, password) {
    await waitForRnPaint(this.driver, 1500);
    await this._clickEmailTabIfPresent();

    await this._fillEditText(0, this.emailFieldRatio, email);
    await this._fillEditText(1, this.passwordFieldRatio, password);

    await this._hideKeyboard();
    await this._submitLogin();
    await waitForRnPaint(this.driver, 3000);
  }

  async _clickEmailTabIfPresent() {
    const emailTab = await this._findAnyDisplayed(this.elements.emailTab, 1500);
    if (emailTab) {
      await this.click(emailTab);
      await this.driver.pause(500);
    }
  }

  /**
   * @param {number} index
   * @param {{ x: number, y: number }} ratio
   * @param {string} value
   */
  async _fillEditText(index, ratio, value) {
    await waitForRnPaint(this.driver, 400);

    const inputs = await this.driver.$$('android.widget.EditText');
    if (inputs.length > index) {
      try {
        await inputs[index].click();
        await inputs[index].clearValue();
        await inputs[index].setValue(value);
        return;
      } catch {
        await tapAtRatio(this.driver, ratio);
        await this._typeText(value);
        return;
      }
    }

    const selector = index === 0 ? this.elements.emailInput : this.elements.passwordInput;
    if (await this.isDisplayed(selector, 2000)) {
      try {
        await this.type(selector, value);
        return;
      } catch {
        // fallback ниже
      }
    }

    await tapAtRatio(this.driver, ratio);
    await this._typeText(value);
  }

  /**
   * @param {string} value
   */
  async _typeText(value) {
    await this.driver.pause(300);
    try {
      await this.driver.execute('mobile: type', { text: value });
    } catch {
      await this.driver.setValue(value);
    }
  }

  async _submitLogin() {
    const submitSelector = await this._findAnyDisplayed(this.elements.submitButton, 2000);
    if (submitSelector) {
      await this.click(submitSelector);
      return;
    }

    await tapAtRatio(this.driver, this.submitButtonRatio);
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

  async _hideKeyboard() {
    try {
      await this.driver.hideKeyboard();
    } catch {
      // клавиатура могла не открыться
    }
  }
}
