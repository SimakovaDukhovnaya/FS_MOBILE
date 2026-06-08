import { BaseScreen } from '../base.screen.js';

/**
 * Экран выдачи туров (после «Найти»).
 */
export class SearchResultsScreen extends BaseScreen {
  get elements() {
    return {
      header: '~headerSearchResults',
      hotelCard: '~hotelCard',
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
      (await this.isDisplayed(this.elements.header, 2000)) ||
      (await this.isDisplayed(this.elements.filtersByText, 2000)) ||
      (await this.isDisplayed(this.elements.filterBlock, 2000))
    );
  }

  /**
   * Ждём переход на выдачу (заголовок или карточки).
   *
   * @param {number} [timeout]
   */
  async waitForOpened(timeout = 60000) {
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
   * Ждём загрузки карточек отелей.
   *
   * @param {number} [timeout]
   */
  async waitForResultsLoaded(timeout = 60000) {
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
}
