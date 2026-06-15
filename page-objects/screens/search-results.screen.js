import { tapAtRatio } from '../../helpers/gestures.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Экран выдачи (туры / отели после «Найти»).
 */
export class SearchResultsScreen extends BaseScreen {
  /** Нижний тег «Отели» с лупой на выдаче (1080x2400, empiric) */
  hotelsSearchTagRatio = { x: 0.28, y: 0.935 };
  /** Первая карточка отеля в списке */
  firstHotelCardRatio = { x: 0.5, y: 0.38 };

  get elements() {
    return {
      header: '~headerSearchResults',
      hotelCard: '~hotelCard',
      filterBlock: '~filterBlock',
      filtersByText: 'android=new UiSelector().text("Фильтры")',
      hotelButtonPrice: '~hotelButtonPrice',
      hotelsSearchTag: '~hotelsSearchTag',
      hotelsSearchTagAlt: [
        'android=new UiSelector().descriptionContains("Отели")',
        'android=new UiSelector().descriptionContains("Поиск отелей")',
        'android=new UiSelector().text("Отели").clickable(true)',
        'android=new UiSelector().textContains("Отели")',
      ],
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
    };
  }

  /**
   * Элемент с текстом в нижней части экрана (теги / чипы над таббаром).
   *
   * @param {string} text
   * @param {number} [minYRatio]
   */
  async _findBottomTextElement(text, minYRatio = 0.72) {
    const { height } = await this.driver.getWindowRect();
    const minY = Math.round(height * minYRatio);
    const candidates = await this.driver.$$(`android=new UiSelector().textContains("${text}")`);

    /** @type {{ element: import('webdriverio').ChainablePromiseElement, y: number } | null} */
    let best = null;

    for (const element of candidates) {
      if (!(await element.isDisplayed().catch(() => false))) {
        continue;
      }

      const location = await element.getLocation();
      if (location.y < minY) {
        continue;
      }

      if (!best || location.y > best.y) {
        best = { element, y: location.y };
      }
    }

    return best?.element ?? null;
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

  /**
   * Тег «Отели» с лупой внизу выдачи — открывает поиск по отелям.
   *
   * @returns {Promise<string>}
   */
  async tapHotelsSearchTag() {
    await this.waitForOpened(90000);

    if (await this.isDisplayed(this.elements.hotelsSearchTag, 2000)) {
      await this.click(this.elements.hotelsSearchTag);
      return this.elements.hotelsSearchTag;
    }

    for (const selector of this.elements.hotelsSearchTagAlt) {
      if (await this.isDisplayed(selector, 1500)) {
        const element = await this.$(selector);
        const location = await element.getLocation();
        const { height } = await this.driver.getWindowRect();

        if (location.y >= height * 0.72) {
          await this.click(selector);
          return selector;
        }
      }
    }

    const bottomTag = await this._findBottomTextElement('Отели');
    if (bottomTag) {
      await bottomTag.click();
      return 'bottomText:Отели';
    }

    const point = await tapAtRatio(this.driver, this.hotelsSearchTagRatio);
    return `tap@(${point.x},${point.y})`;
  }

  /**
   * Первая карточка отеля на выдаче.
   *
   * @returns {Promise<string>}
   */
  async tapFirstHotelCard() {
    const hotelCards = await this.driver.$$('~hotelCard');
    if (hotelCards.length > 0 && (await hotelCards[0].isDisplayed().catch(() => false))) {
      await hotelCards[0].click();
      return this.elements.hotelCard;
    }

    if (await this.isDisplayed(this.elements.hotelButtonPrice, 3000)) {
      const priceButtons = await this.driver.$$('~hotelButtonPrice');
      if (priceButtons.length > 0) {
        await priceButtons[0].click();
        return this.elements.hotelButtonPrice;
      }
    }

    const point = await tapAtRatio(this.driver, this.firstHotelCardRatio);
    return `tap@(${point.x},${point.y})`;
  }
}
