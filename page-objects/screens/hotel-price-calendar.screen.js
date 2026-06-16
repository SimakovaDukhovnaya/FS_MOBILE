import { BaseScreen } from '../base.screen.js';

/**
 * Экран «Календарь цен» с карточки отеля.
 */
export class HotelPriceCalendarScreen extends BaseScreen {
  get elements() {
    return {
      backButton: '~arrowBack',
      title: [
        'android=new UiSelector().textContains("Календарь цен")',
        'android=new UiSelector().textContains("календар")',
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

    const source = (await this.driver.getPageSource()).toLowerCase();
    return source.includes('календар') && source.includes('цен');
  }

  /**
   * @param {number} [timeout]
   */
  async waitForOpened(timeout = 30000) {
    await this.driver.waitUntil(async () => this.isOpened(), {
      timeout,
      interval: 500,
      timeoutMsg: 'Экран «Календарь цен» не открылся',
    });

    console.log('[hotelPriceCalendar] экран «Календарь цен» открыт');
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
