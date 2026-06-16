import { BaseScreen } from '../base.screen.js';

export class HotelReviewsScreen extends BaseScreen {
  get elements() {
    return {
      backButton: '~arrowBack',
      title: [
        'android=new UiSelector().textContains("Отзыв")',
        'android=new UiSelector().textContains("отзыв")',
      ],
      leaveReview: [
        'android=new UiSelector().textContains("Оставить отзыв")',
        'android=new UiSelector().textContains("оцен")',
      ],
    };
  }

  async isOpened() {
    for (const selector of this.elements.title) {
      if (await this.isDisplayed(selector, 1500)) {
        return true;
      }
    }

    return false;
  }

  async waitForOpened(timeout = 20000) {
    await this.driver.waitUntil(async () => this.isOpened(), {
      timeout,
      interval: 500,
      timeoutMsg: 'Экран отзывов не открылся',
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
