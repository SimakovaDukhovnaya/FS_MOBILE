import { assertNoBookingErrorModal } from '../../helpers/booking-error.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Карточка тура / отеля (экран после тапа по выдаче).
 */
export class HotelCardScreen extends BaseScreen {
  get elements() {
    return {
      tourHeader: '~tourHeader',
      hotelName: '~hotelName',
      tourMainDescription: '~tourMainDescription',
      backButton: '~arrowBack',
      bottomPriceButton: '~tourScreenBottomPriceButton',
    };
  }

  /**
   * @param {number} [timeout]
   */
  async waitForLoaded(timeout = 60000) {
    await this.waitForAnyDisplayed(
      [
        this.elements.tourHeader,
        this.elements.hotelName,
        this.elements.tourMainDescription,
      ],
      timeout
    );
    console.log('[hotelCard] карточка тура загружена');
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isLoaded() {
    return (
      (await this.isDisplayed(this.elements.tourHeader, 2000)) ||
      (await this.isDisplayed(this.elements.hotelName, 2000)) ||
      (await this.isDisplayed(this.elements.tourMainDescription, 2000))
    );
  }

  async assertNoBookingError() {
    await assertNoBookingErrorModal(this);
  }

  async goBack() {
    if (await this.isDisplayed(this.elements.backButton, 3000)) {
      await this.click(this.elements.backButton);
    } else {
      await this.driver.back();
    }
    await this.driver.pause(1500);
    console.log('[hotelCard] выход из карточки');
  }
}
