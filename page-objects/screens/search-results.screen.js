import { assertNoBookingErrorModal } from '../../helpers/booking-error.js';
import { swipeUp } from '../../helpers/gestures.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Экран выдачи туров (после «Найти» или перехода из сторис).
 */
export class SearchResultsScreen extends BaseScreen {
  get elements() {
    return {
      header: '~headerSearchResults',
      hotelCard: '~hotelCard',
      hotelCardByDesc: 'android=new UiSelector().description("hotelCard")',
      filterBlock: '~filterBlock',
      filtersByText: 'android=new UiSelector().text("Фильтры")',
      hotelButtonPrice: '~hotelButtonPrice',
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
    };
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isLoaded() {
    return (
      (await this.isDisplayed(this.elements.hotelCard, 2000)) ||
      (await this.isDisplayed(this.elements.hotelCardByDesc, 2000)) ||
      (await this.isDisplayed(this.elements.header, 2000)) ||
      (await this.isDisplayed(this.elements.filtersByText, 2000)) ||
      (await this.isDisplayed(this.elements.filterBlock, 2000))
    );
  }

  /**
   * @param {number} [timeout]
   */
  async waitForOpened(timeout = 90000) {
    await this.driver.waitUntil(
      async () => this.isLoaded(),
      {
        timeout,
        interval: 1000,
        timeoutMsg: 'Экран выдачи не открылся',
      }
    );
    console.log('[searchResults] выдача открыта');
  }

  /**
   * @param {number} [timeout]
   */
  async waitForResultsLoaded(timeout = 90000) {
    await this.waitForOpened(timeout);

    const loader = await this.$(this.elements.loader);
    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // без лоадера
    }

    await this.driver.waitUntil(
      async () => {
        return (
          (await this.isDisplayed(this.elements.hotelCard, 1000)) ||
          (await this.isDisplayed(this.elements.hotelCardByDesc, 1000)) ||
          (await this.isDisplayed(this.elements.hotelButtonPrice, 1000))
        );
      },
      {
        timeout,
        interval: 1000,
        timeoutMsg: 'Карточки отелей на выдаче не появились',
      }
    );

    console.log('[searchResults] карточки загружены');
  }

  /**
   * @returns {Promise<number>}
   */
  async getHotelCardsCount() {
    let cards = await this.driver.$$(this.elements.hotelCard);
    if (cards.length === 0) {
      cards = await this.driver.$$(this.elements.hotelCardByDesc);
    }
    return cards.length;
  }

  /**
   * @param {number} [index]
   * @returns {Promise<string>}
   */
  async tapHotelCard(index = 0) {
    let cards = await this.driver.$$(this.elements.hotelCard);
    if (cards.length === 0) {
      cards = await this.driver.$$(this.elements.hotelCardByDesc);
    }

    if (cards.length > index) {
      await cards[index].click();
      await this.driver.pause(2000);
      console.log(`[searchResults] тап по карточке #${index}`);
      return `hotelCard#${index}`;
    }

    if (await this.isDisplayed(this.elements.hotelButtonPrice, 3000)) {
      await this.click(this.elements.hotelButtonPrice);
      await this.driver.pause(2000);
      console.log('[searchResults] тап по hotelButtonPrice');
      return '~hotelButtonPrice';
    }

    throw new Error(`На выдаче нет карточки с индексом ${index}`);
  }

  async swipeResultsDown() {
    await swipeUp(this.driver, { startY: 0.72, endY: 0.35, duration: 700 });
    await this.driver.pause(800);
  }

  async assertNoBookingError() {
    await assertNoBookingErrorModal(this);
  }
}
