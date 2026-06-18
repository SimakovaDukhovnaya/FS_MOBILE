import { HotelCardScreen } from './hotel-card.screen.js';

const CHOOSE_TOUR_SELECTORS = [
  'android=new UiSelector().textContains("Выбрать тур")',
  'android=new UiSelector().textContains("Забронировать")',
  'android=new UiSelector().textContains("Продолжить")',
];

/**
 * Карточка тура на выдаче (Akra V Hotel и т.п.).
 */
export class TourCardScreen extends HotelCardScreen {
  /**
   * «Выбрать номер» — основной CTA на карточке тура перед бронированием.
   *
   * @returns {Promise<string | null>}
   */
  async tapChooseRoom() {
    return super.tapChooseRoom();
  }

  /**
   * @returns {Promise<string | null>}
   */
  async tapChooseTour() {
    await this.scrollUntilText('Выбрать тур', 6);

    const selector = await this._anyDisplayed(CHOOSE_TOUR_SELECTORS, 8000);
    if (!selector) {
      return null;
    }

    await this.click(selector);
    console.log('[tourCard] нажато «Выбрать тур»');
    return selector;
  }
}
