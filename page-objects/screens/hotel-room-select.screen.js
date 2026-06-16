import { BaseScreen } from '../base.screen.js';

/**
 * Экран «Выбор номера» с карточки отеля.
 */
export class HotelRoomSelectScreen extends BaseScreen {
  get elements() {
    return {
      backButton: '~arrowBack',
      title: [
        'android=new UiSelector().textContains("Выбор номера")',
        'android=new UiSelector().textContains("Выберите номер")',
      ],
    };
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isOpened() {
    for (const selector of this.elements.title) {
      if (await this.isDisplayed(selector, 1500)) {
        return true;
      }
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
