import { BaseScreen } from '../base.screen.js';

export class HotelMapScreen extends BaseScreen {
  get elements() {
    return {
      backButton: '~arrowBack',
      mapTitle: [
        'android=new UiSelector().textContains("карт")',
        'android=new UiSelector().textContains("Карт")',
        'android=new UiSelector().textContains("Расположение")',
      ],
    };
  }

  async isOpened() {
    for (const selector of this.elements.mapTitle) {
      if (await this.isDisplayed(selector, 1500)) {
        return true;
      }
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    return source.includes('map') || source.includes('карт');
  }

  async waitForOpened(timeout = 20000) {
    await this.driver.waitUntil(async () => this.isOpened(), {
      timeout,
      interval: 500,
      timeoutMsg: 'Экран карты отеля не открылся',
    });
  }

  async tapBack() {
    if (await this.isDisplayed(this.elements.backButton, 3000)) {
      await this.click(this.elements.backButton);
      return this.elements.backButton;
    }

    await this.driver.pressKeyCode(4);
    return 'keyBack';
  }
}
