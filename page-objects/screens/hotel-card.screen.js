import { BaseScreen } from '../base.screen.js';

/**
 * Карточка / экран отеля после выбора на выдаче.
 */
export class HotelCardScreen extends BaseScreen {
  get elements() {
    return {
      backButton: '~arrowBack',
      hotelTitle: '~hotelTitle',
      bookButton: 'android=new UiSelector().textContains("Забронировать")',
      chooseRoom: 'android=new UiSelector().textContains("Выбрать номер")',
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
    };
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isLoaded() {
    return (
      (await this.isDisplayed(this.elements.backButton, 2000)) ||
      (await this.isDisplayed(this.elements.hotelTitle, 2000)) ||
      (await this.isDisplayed(this.elements.bookButton, 2000)) ||
      (await this.isDisplayed(this.elements.chooseRoom, 2000))
    );
  }

  /**
   * @param {number} [timeout]
   */
  async waitForLoaded(timeout = 60000) {
    const loader = await this.$(this.elements.loader);
    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // без лоадера
    }

    await this.driver.waitUntil(async () => this.isLoaded(), {
      timeout,
      interval: 1000,
      timeoutMsg: 'Карточка отеля не открылась',
    });

    console.log('[hotelCard] карточка отеля открыта');
  }
}
