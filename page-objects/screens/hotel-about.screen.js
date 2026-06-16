import { BaseScreen } from '../base.screen.js';

export class HotelAboutScreen extends BaseScreen {
  get elements() {
    return {
      backButton: '~arrowBack',
      title: 'android=new UiSelector().textContains("Об отеле")',
    };
  }

  async isOpened() {
    return this.isDisplayed(this.elements.title, 3000);
  }

  async waitForOpened(timeout = 20000) {
    await this.driver.waitUntil(async () => this.isOpened(), {
      timeout,
      interval: 500,
      timeoutMsg: 'Экран «Об отеле» не открылся',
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
