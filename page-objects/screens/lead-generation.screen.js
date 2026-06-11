import { tapAtRatio } from '../../helpers/gestures.js';
import { waitForRnPaint, waitForTextHiddenInPage, waitForTextInPage } from '../../helpers/rn.js';
import { BaseScreen } from '../base.screen.js';

const FORM_TITLE = 'Оставьте заявку';
const SUBSCRIBE_LABEL = 'Подписаться';

export const LEAD_GEN_ERRORS = {
  nameEmpty: 'Имя не может быть пустым',
  nameCyrillicOnly: 'Имя должно содержать только кириллицу',
  phoneEmpty: 'Введите телефон',
  phoneInvalid: 'Номер телефона указан некорректно',
  phoneIncomplete: 'Номер телефона указан не полностью',
};

/**
 * Боттомшит «Подберём тур» — форма лидогенерации.
 */
export class LeadGenerationScreen extends BaseScreen {
  subscribeButtonRatio = { x: 0.5, y: 0.88 };

  get elements() {
    return {
      formTitle: `android=new UiSelector().textContains("${FORM_TITLE}")`,
      subscribeButton: `android=new UiSelector().text("${SUBSCRIBE_LABEL}")`,
      nameInput: 'android=new UiSelector().className("android.widget.EditText").instance(0)',
      phoneInput: 'android=new UiSelector().className("android.widget.EditText").instance(1)',
      phoneClearButton: [
        'android=new UiSelector().description("Очистить")',
        'android=new UiSelector().description("clear")',
        'android=new UiSelector().description("Clear text")',
      ],
    };
  }

  /**
   * @param {number} [timeout]
   */
  async waitForOpened(timeout = 15000) {
    const uiSelector = await this._findAnyDisplayed(
      [this.elements.formTitle, this.elements.subscribeButton, this.elements.nameInput],
      timeout
    );

    if (!uiSelector) {
      await waitForRnPaint(this.driver, 2000);
      await this._waitForEditTexts(1, timeout);
    }
  }

  /**
   * @param {number} minCount
   * @param {number} timeout
   */
  async _waitForEditTexts(minCount, timeout) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
      const inputs = await this.driver.$$('android.widget.EditText');
      if (inputs.length >= minCount) {
        return;
      }
      await this.driver.pause(400);
    }

    throw new Error(`Форма лидогенерации не открылась за ${timeout}ms`);
  }

  /**
   * @param {number} [timeout]
   */
  async expectPrefilledFromProfile(timeout = 10000) {
    const name = await this.getInputValue(this.elements.nameInput, timeout);
    const phoneDigits = await this.getPhoneDigitCount(timeout);

    expect(name.trim().length).toBeGreaterThan(0);
    expect(phoneDigits).toBeGreaterThan(0);
  }

  async clearNameField() {
    await this.focusAndClear(this.elements.nameInput);
  }

  async clearPhoneViaCross() {
    const clicked = await this._tapPhoneClearButton();
    if (!clicked) {
      await this.focusAndClear(this.elements.phoneInput);
    }
  }

  async tapSubscribe() {
    const selector = await this._findAnyDisplayed([this.elements.subscribeButton], 3000);
    if (selector) {
      await this.click(selector);
      return;
    }

    await tapAtRatio(this.driver, this.subscribeButtonRatio);
    await waitForRnPaint(this.driver, 800);
  }

  /**
   * @param {string} value
   */
  async typeName(value) {
    await this._typeInEditText(0, value);
  }

  /**
   * @param {string} digits — только цифры номера (без +7)
   */
  async typePhoneDigits(digits) {
    await this._typeInEditText(1, digits);
  }

  /**
   * @param {number} index
   * @param {string} value
   */
  async _typeInEditText(index, value) {
    const selector =
      index === 0 ? this.elements.nameInput : this.elements.phoneInput;

    if (await this.isDisplayed(selector, 2000)) {
      const input = await this.$(selector);
      await input.click();
      await input.setValue(value);
      return;
    }

    const inputs = await this.driver.$$('android.widget.EditText');
    if (inputs.length <= index) {
      throw new Error(`EditText #${index} не найден в форме лидогенерации.`);
    }
    await inputs[index].click();
    await inputs[index].setValue(value);
  }

  /**
   * @param {string} text
   * @param {number} [timeout]
   */
  async expectErrorMessage(text, timeout = 5000) {
    const selector = `android=new UiSelector().textContains("${text}")`;
    try {
      const el = await this.$(selector);
      await el.waitForDisplayed({ timeout: Math.min(timeout, 3000) });
      return;
    } catch {
      // RN: текст ошибки может быть только в page source
    }

    const found = await waitForTextInPage(this.driver, text, timeout);
    if (!found) {
      throw new Error(`Не найдено сообщение валидации: «${text}»`);
    }
  }

  /**
   * @param {string} text
   * @param {number} [timeout]
   */
  async expectErrorMessageHidden(text, timeout = 3000) {
    const selector = `android=new UiSelector().textContains("${text}")`;
    const el = await this.$(selector);
    const deadline = Date.now() + Math.min(timeout, 2000);

    while (Date.now() < deadline) {
      const visible = await el.isDisplayed().catch(() => false);
      if (!visible) {
        break;
      }
      await this.driver.pause(200);
    }

    const hidden = await waitForTextHiddenInPage(this.driver, text, timeout);
    if (!hidden) {
      throw new Error(`Ожидали скрытие ошибки «${text}»`);
    }
  }

  async expectNameEmpty() {
    const value = await this.getInputValue(this.elements.nameInput);
    expect(value.trim()).toBe('');
  }

  async expectPhoneEmpty() {
    const digits = await this.getPhoneDigitCount();
    expect(digits).toBe(0);
  }

  /**
   * @param {number} expectedDigits
   */
  async expectPhoneDigitCount(expectedDigits) {
    const digits = await this.getPhoneDigitCount();
    expect(digits).toBe(expectedDigits);
  }

  async expectNameValid(value) {
    const current = await this.getInputValue(this.elements.nameInput);
    expect(current).toContain(value);
    await this.expectErrorMessageHidden(LEAD_GEN_ERRORS.nameEmpty);
    await this.expectErrorMessageHidden(LEAD_GEN_ERRORS.nameCyrillicOnly);
  }

  async expectPhoneValid() {
    await this.expectErrorMessageHidden(LEAD_GEN_ERRORS.phoneInvalid);
    await this.expectErrorMessageHidden(LEAD_GEN_ERRORS.phoneIncomplete);
    await this.expectErrorMessageHidden(LEAD_GEN_ERRORS.phoneEmpty);
  }

  /**
   * @param {string} selector
   * @param {number} [timeout]
   * @returns {Promise<string>}
   */
  async getInputValue(selector, timeout = 10000) {
    if (await this.isDisplayed(selector, 2000)) {
      const element = await this.$(selector);
      const text = await element.getText();
      if (text) {
        return text;
      }
      const attr = await element.getAttribute('text');
      if (attr) {
        return attr;
      }
    }

    const inputs = await this.driver.$$('android.widget.EditText');
    const index = selector === this.elements.nameInput ? 0 : 1;
    if (inputs.length > index) {
      const text = await inputs[index].getText();
      if (text) {
        return text;
      }
      const attr = await inputs[index].getAttribute('text');
      return attr || '';
    }

    throw new Error(`Не удалось прочитать значение поля за ${timeout}ms`);
  }

  /**
   * @param {number} [timeout]
   * @returns {Promise<number>}
   */
  async getPhoneDigitCount(timeout = 10000) {
    const raw = await this.getInputValue(this.elements.phoneInput, timeout);
    return raw.replace(/\D/g, '').length;
  }

  /**
   * @param {string} selector
   */
  async focusAndClear(selector) {
    if (await this.isDisplayed(selector, 2000)) {
      const element = await this.$(selector);
      await element.click();
      await element.clearValue();
      return;
    }

    const index = selector === this.elements.nameInput ? 0 : 1;
    const inputs = await this.driver.$$('android.widget.EditText');
    if (inputs.length > index) {
      await inputs[index].click();
      await inputs[index].clearValue();
    }
  }

  /**
   * @returns {Promise<boolean>}
   */
  async _tapPhoneClearButton() {
    for (const clearSelector of this.elements.phoneClearButton) {
      const el = await this.$(clearSelector);
      if (await el.isDisplayed().catch(() => false)) {
        await el.click();
        return true;
      }
    }

    const phone = await this._getPhoneElement();
    if (!phone) {
      return false;
    }

    const location = await phone.getLocation();
    const size = await phone.getSize();
    const x = location.x + size.width - 20;
    const y = location.y + size.height / 2;

    await this.driver.performActions([
      {
        type: 'pointer',
        id: 'finger1',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x: Math.round(x), y: Math.round(y) },
          { type: 'pointerDown', button: 0 },
          { type: 'pause', duration: 100 },
          { type: 'pointerUp', button: 0 },
        ],
      },
    ]);
    await this.driver.releaseActions();
    return true;
  }

  async _getPhoneElement() {
    if (await this.isDisplayed(this.elements.phoneInput, 1000)) {
      return this.$(this.elements.phoneInput);
    }

    const inputs = await this.driver.$$('android.widget.EditText');
    return inputs.length > 1 ? inputs[1] : null;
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
        if (await this.isDisplayed(selector, 500)) {
          return selector;
        }
      }
      await this.driver.pause(300);
    }

    return null;
  }
}
