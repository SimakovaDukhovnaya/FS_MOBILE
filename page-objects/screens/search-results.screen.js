import { tapCoordinateSets } from '../../config/tap-coordinates.js';
import { tapAtRatio } from '../../helpers/gestures.js';
import { ratioPoints, tapUntilSuccess } from '../../helpers/tap-fallbacks.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Экран выдачи (туры / отели после «Найти»).
 */
export class SearchResultsScreen extends BaseScreen {
  /** Первая карточка отеля в списке */
  firstHotelCardRatio = { x: 0.5, y: 0.38 };

  get elements() {
    return {
      header: '~headerSearchResults',
      hotelCard: '~hotelCard',
      filterBlock: '~filterBlock',
      filtersByText: 'android=new UiSelector().text("Фильтры")',
      hotelButtonPrice: '~hotelButtonPrice',
      hotelSearchButton: '~hotelSearchButton',
      hotelsSearchTag: '~hotelsSearchTag',
      hotelSearchTagAlt: [
        'android=new UiSelector().text("Отель")',
        'android=new UiSelector().textContains("Отель")',
        'android=new UiSelector().descriptionContains("Отель")',
        'android=new UiSelector().descriptionContains("Поиск отелей")',
      ],
      hotelsSearchSheet: [
        'android=new UiSelector().text("Поиск отеля")',
        'android=new UiSelector().textContains("Введите название отеля")',
        'android=new UiSelector().text("Все отели")',
        'android=new UiSelector().text("Применить")',
        '~findHotels',
        'android=new UiSelector().textContains("Куда")',
        'android=new UiSelector().textContains("Заезд")',
        'android=new UiSelector().textContains("Выезд")',
      ],
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
    };
  }

  /**
   * Элемент с текстом в верхней части экрана (чипы фильтров под шапкой).
   *
   * @param {string} text
   * @param {number} [maxYRatio]
   */
  async _findTopTextElement(text, maxYRatio = 0.25) {
    const { height } = await this.driver.getWindowRect();
    const maxY = Math.round(height * maxYRatio);
    const candidates = await this.driver.$$(`android=new UiSelector().textContains("${text}")`);

    /** @type {{ element: import('webdriverio').ChainablePromiseElement, y: number } | null} */
    let best = null;

    for (const element of candidates) {
      if (!(await element.isDisplayed().catch(() => false))) {
        continue;
      }

      const location = await element.getLocation();
      if (location.y > maxY) {
        continue;
      }

      if (!best || location.y > best.y) {
        best = { element, y: location.y };
      }
    }

    return best?.element ?? null;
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
   * Кнопка «Фильтры» на выдаче — открывает шит фильтров.
   *
   * @returns {Promise<string>}
   */
  async tapFilters() {
    await this.waitForOpened(90000);

    if (await this.isDisplayed(this.elements.filterBlock, 2000)) {
      await this.click(this.elements.filterBlock);
      console.log('[searchResults] открыты фильтры: filterBlock');
      return this.elements.filterBlock;
    }

    const topChip = await this._findTopTextElement('Фильтры', 0.22);
    if (topChip) {
      await topChip.click();
      console.log('[searchResults] открыты фильтры: topText:Фильтры');
      return 'topText:Фильтры';
    }

    await this.click(this.elements.filtersByText);
    console.log('[searchResults] открыты фильтры: filtersByText');
    return this.elements.filtersByText;
  }

  /**
   * @param {string} label
   * @returns {Promise<boolean>}
   */
  async isFilterChipVisible(label) {
    return Boolean(await this._findTopTextElement(label, 0.22));
  }

  /**
   * После «Применить» в фильтрах — ждём обновлённую выдачу (карточки).
   * Чип фильтра не обязателен: RN не всегда отдаёт «Анталья» в a11y.
   *
   * @param {string} [filterLabel]
   * @param {number} [timeout]
   */
  async waitForFiltersApplied(filterLabel, timeout = 90000) {
    const loader = await this.$(this.elements.loader);
    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // без лоадера
    }

    await this.waitForResultsLoaded(timeout);

    if (filterLabel && (await this.isFilterChipVisible(filterLabel))) {
      console.log(`[searchResults] фильтр на выдаче: ${filterLabel}`);
    } else if (filterLabel) {
      console.warn(
        `[searchResults] чип «${filterLabel}» не виден в a11y — продолжаем к «Отель» → поиск отеля`
      );
    }

    console.log('[searchResults] выдача обновлена после фильтров');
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
   * Кнопка «Отель» (лупа) на выдаче — открывает шит «Поиск отеля».
   *
   * @returns {Promise<string>}
   */
  async tapHotelsSearchTag() {
    await this.waitForOpened(90000);

    for (const selector of [
      this.elements.hotelSearchButton,
      this.elements.hotelsSearchTag,
      ...this.elements.hotelSearchTagAlt,
    ]) {
      if (await this.isDisplayed(selector, 800)) {
        const element = await this.$(selector);
        const location = await element.getLocation();
        const { height } = await this.driver.getWindowRect();

        if (selector.includes('Отель') && location.y < height * 0.65) {
          continue;
        }

        await this.click(selector);
        if (await this._hasHotelsSearchSheet()) {
          return selector;
        }
      }
    }

    const bottomTag = await this._findBottomTextElement('Отель', 0.78);
    if (bottomTag) {
      await bottomTag.click();
      if (await this._hasHotelsSearchSheet()) {
        return 'bottomText:Отель';
      }
    }

    const points = await ratioPoints(this.driver, tapCoordinateSets.resultsHotelSearchButton.ratios);
    const point = await tapUntilSuccess(
      this.driver,
      points,
      async () => this._hasHotelsSearchSheet(),
      { pauseMs: 1200, logPrefix: '[searchResults] pill «Отель»' }
    );

    return `tap@(${point.x},${point.y})`;
  }

  async _hasHotelsSearchSheet() {
    for (const selector of this.elements.hotelsSearchSheet) {
      if (await this.isDisplayed(selector, 800)) {
        return true;
      }
    }

    if (await this.isDisplayed('~findHotels', 800)) {
      return true;
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    return (
      source.includes('поиск отеля') ||
      source.includes('введите название отеля') ||
      source.includes('findhotels')
    );
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isHotelsSearchOpened() {
    return this._hasHotelsSearchSheet();
  }

  /** @returns {Promise<boolean>} */
  async isHotelSearchButtonVisible() {
    for (const selector of [
      this.elements.hotelSearchButton,
      ...this.elements.hotelSearchTagAlt,
    ]) {
      if (await this.isDisplayed(selector, 1000)) {
        return true;
      }
    }

    return Boolean(await this._findBottomTextElement('Отель', 0.78));
  }

  /**
   * После тапа «Отель» — форма поиска или смена экрана.
   *
   * @param {number} [timeout]
   */
  async waitForHotelsSearchOpened(timeout = 30000) {
    await this.driver.waitUntil(async () => this.isHotelsSearchOpened(), {
      timeout,
      interval: 800,
      timeoutMsg: 'Поиск по отелям не открылся после тапа «Отель»',
    });

    console.log('[searchResults] поиск по отелям открыт');
  }

  /**
   * @param {string} hotelName
   * @returns {Promise<import('webdriverio').ChainablePromiseElement | null>}
   */
  async _findHotelResultLabel(hotelName) {
    if (await this._hasHotelsSearchSheet()) {
      return null;
    }

    if (!(await this.isLoaded())) {
      return null;
    }

    const { height } = await this.driver.getWindowRect();
    const maxY = Math.round(height * 0.72);
    const candidates = await this.driver.$$(`android=new UiSelector().textContains("${hotelName}")`);

    for (const element of candidates) {
      if (!(await element.isDisplayed().catch(() => false))) {
        continue;
      }

      const className = await element.getAttribute('className');
      if (className?.includes('EditText')) {
        continue;
      }

      const location = await element.getLocation();
      if (location.y > maxY) {
        continue;
      }

      return element;
    }

    return null;
  }

  /**
   * @param {string} hotelName
   * @returns {Promise<boolean>}
   */
  async isHotelInResults(hotelName) {
    return Boolean(await this._findHotelResultLabel(hotelName));
  }

  /**
   * После «Применить» в шите — ждём отфильтрованную выдачу с отелем.
   *
   * @param {string} hotelName
   * @param {number} [timeout]
   */
  async waitForHotelInResults(hotelName, timeout = 90000) {
    const loader = await this.$(this.elements.loader);
    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout });
      }
    } catch {
      // без лоадера
    }

    await this.driver.waitUntil(
      async () => this.isHotelInResults(hotelName),
      {
        timeout,
        interval: 1000,
        timeoutMsg: `Отель «${hotelName}» не появился на выдаче после «Применить»`,
      }
    );

    console.log(`[searchResults] отель на выдаче: ${hotelName}`);
  }

  /**
   * Тап по карточке отеля на выдаче (по названию, иначе первая карточка).
   *
   * @param {string} hotelName
   * @returns {Promise<string>}
   */
  async tapHotelCard(hotelName) {
    const label = await this._findHotelResultLabel(hotelName);
    if (label) {
      await label.click();
      console.log(`[searchResults] тап по карточке «${hotelName}»`);
      return `text:${hotelName}`;
    }

    const hotelCards = await this.driver.$$('~hotelCard');
    for (const card of hotelCards) {
      if (!(await card.isDisplayed().catch(() => false))) {
        continue;
      }

      const text = await card.getText().catch(() => '');
      const contentDesc = (await card.getAttribute('content-desc')) ?? '';
      if (text.includes(hotelName) || contentDesc.includes(hotelName)) {
        await card.click();
        console.log(`[searchResults] тап ~hotelCard «${hotelName}»`);
        return this.elements.hotelCard;
      }
    }

    console.warn(`[searchResults] «${hotelName}» не найден для тапа — fallback на первую карточку`);
    return this.tapFirstHotelCard();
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
