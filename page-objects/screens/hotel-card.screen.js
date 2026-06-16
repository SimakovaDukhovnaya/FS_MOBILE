import { swipeLeft } from '../../helpers/gestures.js';
import { idlePause } from '../../helpers/visual.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Карточка отеля после выдачи (TK657).
 */
export class HotelCardScreen extends BaseScreen {
  /** Область галереи фото — верх экрана */
  photoGalleryRatio = { startX: 0.78, endX: 0.22, y: 0.22 };

  get elements() {
    return {
      backButton: '~arrowBack',
      shareButton: [
        '~shareButton',
        'android=new UiSelector().descriptionContains("Поделиться")',
        'android=new UiSelector().descriptionContains("Share")',
      ],
      favoriteButton: [
        '~favoriteButton',
        '~addToFavorites',
        'android=new UiSelector().descriptionContains("Избран")',
        'android=new UiSelector().descriptionContains("Favorite")',
      ],
      hotelTitle: '~hotelTitle',
      bookButton: 'android=new UiSelector().textContains("Забронировать")',
      chooseRoom: [
        'android=new UiSelector().textContains("Выбрать номер")',
        'android=new UiSelector().textContains("Выбор номера")',
      ],
      seeAllRooms: 'android=new UiSelector().textContains("Посмотреть всё")',
      copyAddress: 'android=new UiSelector().textContains("Скопировать адрес")',
      foundOffers: 'android=new UiSelector().textContains("Вот что нашли")',
      selectedTag: 'android=new UiSelector().text("Выбран")',
      priceCalendarTab: 'android=new UiSelector().textContains("Календарь цен")',
      reviews: 'android=new UiSelector().textContains("отзыв")',
      showAllReviews: 'android=new UiSelector().textContains("Показать все отзывы")',
      aboutHotel: 'android=new UiSelector().textContains("Об отеле")',
      aboutMore: 'android=new UiSelector().text("Подробнее")',
      allAmenities: 'android=new UiSelector().textContains("Все удобства")',
      checkInOut: 'android=new UiSelector().textContains("Заезд и выезд")',
      includedBlock: 'android=new UiSelector().textContains("В тур включено")',
      accommodationOnly: 'android=new UiSelector().text("Проживание")',
      priceRub: 'android=new UiSelector().textContains("₽")',
      priceFrom: 'android=new UiSelector().textContains("от ")',
      mealType: [
        'android=new UiSelector().textContains("питани")',
        'android=new UiSelector().textContains("Завтрак")',
        'android=new UiSelector().textContains("AI")',
        'android=new UiSelector().textContains("UAI")',
      ],
      roomRow: [
        'android=new UiSelector().textContains("номер")',
        'android=new UiSelector().textContains("Номер")',
        '~roomCard',
      ],
      reviewStar: [
        'android=new UiSelector().descriptionContains("звезд")',
        'android=new UiSelector().textContains("Оцените")',
        'android=new UiSelector().textContains("оценк")',
      ],
      fansBlock: [
        'android=new UiSelector().textContains("фан")',
        'android=new UiSelector().textContains("Фан")',
      ],
      loyaltyWhatIs: 'android=new UiSelector().textContains("Что это?")',
      chooseOtherDates: 'android=new UiSelector().textContains("Выбрать другие даты")',
      refreshSearch: 'android=new UiSelector().textContains("Обновить поиск")',
      noOffersTitle: 'android=new UiSelector().textContains("Нет вариантов")',
      mapHint: [
        'android=new UiSelector().textContains("На карте")',
        'android=new UiSelector().textContains("карт")',
        'android=new UiSelector().descriptionContains("map")',
      ],
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
    };
  }

  /**
   * @param {string[]} selectors
   * @param {number} [timeout]
   */
  async _anyDisplayed(selectors, timeout = 2000) {
    for (const selector of selectors) {
      if (await this.isDisplayed(selector, timeout)) {
        return selector;
      }
    }

    return null;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isLoaded() {
    return (
      (await this.isDisplayed(this.elements.backButton, 2000)) ||
      (await this.isDisplayed(this.elements.hotelTitle, 2000)) ||
      (await this._anyDisplayed(this.elements.chooseRoom, 2000)) !== null ||
      (await this.isDisplayed(this.elements.bookButton, 2000))
    );
  }

  /**
   * @param {string} name
   * @returns {Promise<boolean>}
   */
  async isHotelNamed(name) {
    if (await this.isDisplayed(this.elements.hotelTitle, 2000)) {
      const title = await this.$(this.elements.hotelTitle).getText().catch(() => '');
      if (title.includes(name)) {
        return true;
      }
    }

    const candidates = await this.driver.$$(`android=new UiSelector().textContains("${name}")`);
    for (const element of candidates) {
      if (!(await element.isDisplayed().catch(() => false))) {
        continue;
      }

      const className = await element.getAttribute('className');
      if (className?.includes('EditText')) {
        continue;
      }

      return true;
    }

    return false;
  }

  /**
   * @param {string} name
   * @param {number} [timeout]
   */
  async waitForHotelNamed(name, timeout = 30000) {
    await this.waitForLoaded(timeout);

    await this.driver.waitUntil(async () => this.isHotelNamed(name), {
      timeout: Math.min(timeout, 30000),
      interval: 500,
      timeoutMsg: `На карточке отеля нет названия «${name}»`,
    });

    console.log(`[hotelCard] на карточке: ${name}`);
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

  /**
   * Скролл контента карточки — только средняя зона, без нижнего nav bar / sticky footer.
   */
  async _scrollCardContent() {
    const { width, height } = await this.driver.getWindowRect();

    await this.driver.execute('mobile: scrollGesture', {
      left: Math.round(width * 0.12),
      top: Math.round(height * 0.22),
      width: Math.round(width * 0.76),
      height: Math.round(height * 0.42),
      direction: 'down',
      percent: 0.8,
    });
    await idlePause(this.driver, 400);
  }

  /**
   * @param {string} text
   * @param {number} [maxSwipes]
   */
  async scrollUntilText(text, maxSwipes = 10) {
    for (let attempt = 0; attempt <= maxSwipes; attempt += 1) {
      if (await this.isDisplayed(`android=new UiSelector().textContains("${text}")`, 800)) {
        return true;
      }

      await this._scrollCardContent();
    }

    return false;
  }

  /**
   * @returns {Promise<string>}
   */
  async tapBack() {
    if (await this.isDisplayed(this.elements.backButton, 3000)) {
      await this.click(this.elements.backButton);
      console.log('[hotelCard] нажато «Назад»');
      return this.elements.backButton;
    }

    await this.driver.pressKeyCode(4);
    console.log('[hotelCard] «Назад» через keyBack');
    return 'keyBack';
  }

  /**
   * @returns {Promise<string | null>}
   */
  async tapShare() {
    const selector = await this._anyDisplayed(this.elements.shareButton, 3000);
    if (!selector) {
      return null;
    }

    await this.click(selector);
    console.log('[hotelCard] нажато «Поделиться»');
    return selector;
  }

  async dismissSystemSheet() {
    await this.driver.pressKeyCode(4);
    await idlePause(this.driver, 500);
    console.log('[hotelCard] закрыто системное меню');
  }

  /**
   * @returns {Promise<import('webdriverio').ChainablePromiseElement | null>}
   */
  async _favoriteElement() {
    const selector = await this._anyDisplayed(this.elements.favoriteButton, 3000);
    return selector ? this.$(selector) : null;
  }

  /**
   * @returns {Promise<string>}
   */
  async _favoriteState() {
    const element = await this._favoriteElement();
    if (!element) {
      return 'unknown';
    }

    for (const attr of ['checked', 'selected']) {
      const value = await element.getAttribute(attr);
      if (value === 'true') {
        return 'selected';
      }
    }

    const desc = ((await element.getAttribute('content-desc')) ?? '').toLowerCase();
    if (desc.includes('убрать') || desc.includes('remove')) {
      return 'selected';
    }

    return 'default';
  }

  /**
   * @returns {Promise<{ before: string, afterFirst: string, afterSecond: string, selector: string | null }>}
   */
  async toggleFavoriteTwice() {
    const element = await this._favoriteElement();
    if (!element) {
      return { before: 'unknown', afterFirst: 'unknown', afterSecond: 'unknown', selector: null };
    }

    const selector = await this._anyDisplayed(this.elements.favoriteButton, 1000);
    const before = await this._favoriteState();
    await element.click();
    await idlePause(this.driver, 500);
    const afterFirst = await this._favoriteState();
    await element.click();
    await idlePause(this.driver, 500);
    const afterSecond = await this._favoriteState();

    console.log(`[hotelCard] избранное: ${before} → ${afterFirst} → ${afterSecond}`);
    return { before, afterFirst, afterSecond, selector };
  }

  /**
   * @returns {Promise<boolean>}
   */
  async swipePhotoGallery() {
    const sourceBefore = await this.driver.getPageSource();
    await swipeLeft(this.driver, this.photoGalleryRatio);
    await idlePause(this.driver, 500);
    const sourceAfter = await this.driver.getPageSource();
    const changed = sourceBefore !== sourceAfter;
    console.log(`[hotelCard] свайп фото: ${changed ? 'контент сменился' : 'без изменений'}`);
    return changed;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isRatingVisible() {
    const source = await this.driver.getPageSource();
    return /\d,\d/.test(source) || /\d\.\d/.test(source);
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isReviewsBlockVisible() {
    return this.isDisplayed(this.elements.reviews, 2000);
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isLocationVisible() {
    const source = (await this.driver.getPageSource()).toLowerCase();
    return (
      source.includes('анталь') ||
      source.includes('antalya') ||
      source.includes('турц') ||
      source.includes('turkey')
    );
  }

  /**
   * @returns {Promise<string | null>}
   */
  async tapMapArea() {
    const selector = await this._anyDisplayed(this.elements.mapHint, 2000);
    if (selector) {
      await this.click(selector);
      console.log('[hotelCard] тап по карте');
      return selector;
    }

    const { width, height } = await this.driver.getWindowRect();
    const x = Math.round(width * 0.5);
    const y = Math.round(height * 0.42);
    await this.driver.execute('mobile: clickGesture', { x, y });
    console.log(`[hotelCard] тап по области карты (${x},${y})`);
    return `tap@(${x},${y})`;
  }

  /**
   * @returns {Promise<string | null>}
   */
  async tapCopyAddress() {
    if (!(await this.scrollUntilText('Скопировать адрес', 6))) {
      return null;
    }

    await this.click(this.elements.copyAddress);
    console.log('[hotelCard] нажато «Скопировать адрес»');
    return this.elements.copyAddress;
  }

  /**
   * @returns {Promise<string | null>}
   */
  async tapChooseRoom() {
    await this.scrollUntilText('Выбрать номер', 4);
    const selector = await this._anyDisplayed(this.elements.chooseRoom, 5000);
    if (!selector) {
      return null;
    }

    await this.click(selector);
    console.log('[hotelCard] нажато «Выбрать номер»');
    return selector;
  }

  /**
   * @returns {Promise<string | null>}
   */
  async tapSeeAllRooms() {
    if (!(await this.scrollUntilText('Посмотреть всё', 6))) {
      return null;
    }

    await this.click(this.elements.seeAllRooms);
    console.log('[hotelCard] нажато «Посмотреть всё»');
    return this.elements.seeAllRooms;
  }

  /**
   * @returns {Promise<string | null>}
   */
  async tapPriceCalendarTab() {
    await this.scrollUntilText('Календарь цен', 4);
    if (!(await this.isDisplayed(this.elements.priceCalendarTab, 3000))) {
      return null;
    }

    await this.click(this.elements.priceCalendarTab);
    console.log('[hotelCard] нажат таб «Календарь цен»');
    return this.elements.priceCalendarTab;
  }

  /**
   * @returns {Promise<string | null>}
   */
  async tapReviewsBlock() {
    await this.scrollUntilText('отзыв', 6);
    if (!(await this.isDisplayed(this.elements.reviews, 3000))) {
      return null;
    }

    await this.click(this.elements.reviews);
    console.log('[hotelCard] тап по блоку отзывов');
    return this.elements.reviews;
  }

  /**
   * @returns {Promise<string | null>}
   */
  async tapShowAllReviews() {
    if (!(await this.scrollUntilText('Показать все отзывы', 4))) {
      return this.tapReviewsBlock();
    }

    await this.click(this.elements.showAllReviews);
    console.log('[hotelCard] «Показать все отзывы»');
    return this.elements.showAllReviews;
  }

  /**
   * @returns {Promise<string | null>}
   */
  async tapAboutMore() {
    await this.scrollUntilText('Об отеле', 8);
    if (await this.isDisplayed(this.elements.aboutMore, 2000)) {
      await this.click(this.elements.aboutMore);
      console.log('[hotelCard] «Подробнее» в блоке «Об отеле»');
      return this.elements.aboutMore;
    }

    if (await this.isDisplayed(this.elements.aboutHotel, 2000)) {
      await this.click(this.elements.aboutHotel);
      console.log('[hotelCard] блок «Об отеле»');
      return this.elements.aboutHotel;
    }

    return null;
  }

  /**
   * @returns {Promise<string | null>}
   */
  async tapAllAmenities() {
    await this.scrollUntilText('удобств', 8);

    for (let i = 0; i < 4; i += 1) {
      await swipeLeft(this.driver, { startX: 0.85, endX: 0.15, y: 0.48, duration: 500 });
      await idlePause(this.driver, 300);
      if (await this.isDisplayed(this.elements.allAmenities, 800)) {
        break;
      }
    }

    if (!(await this.isDisplayed(this.elements.allAmenities, 2000))) {
      return null;
    }

    await this.click(this.elements.allAmenities);
    console.log('[hotelCard] «Все удобства»');
    return this.elements.allAmenities;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isPhotoPaginationVisible() {
    const source = await this.driver.getPageSource();
    return (
      source.includes('pagination') ||
      source.includes('indicator') ||
      source.includes('dot') ||
      /\b[•·]\b/.test(source)
    );
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isMapBlockVisible() {
    if ((await this._anyDisplayed(this.elements.mapHint, 2000)) !== null) {
      return true;
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    return source.includes('карт') || source.includes('map');
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isRoomListVisible() {
    for (const selector of this.elements.roomRow) {
      if (await this.isDisplayed(selector, 2000)) {
        return true;
      }
    }

    return false;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isMealTypeVisible() {
    for (const selector of this.elements.mealType) {
      if (await this.isDisplayed(selector, 2000)) {
        return true;
      }
    }

    return false;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isAmenityTagsVisible() {
    const source = (await this.driver.getPageSource()).toLowerCase();
    return source.includes('удобств') || source.includes('wi-fi') || source.includes('бассейн');
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isPriceBlockVisible() {
    return (
      (await this.isDisplayed(this.elements.priceRub, 2000)) ||
      (await this.isDisplayed(this.elements.priceFrom, 2000))
    );
  }

  /**
   * @returns {Promise<boolean>}
   */
  async photoPaginationChangedAfterSwipe() {
    const before = await this.driver.getPageSource();
    await this.swipePhotoGallery();
    const after = await this.driver.getPageSource();
    return before !== after;
  }

  /**
   * @returns {Promise<string | null>}
   */
  async tapFirstRoomCard() {
    await this.scrollUntilText('номер', 8);

    for (const selector of this.elements.roomRow) {
      if (await this.isDisplayed(selector, 2000)) {
        await this.click(selector);
        console.log('[hotelCard] тап по карточке номера');
        return selector;
      }
    }

    const { width, height } = await this.driver.getWindowRect();
    const x = Math.round(width * 0.5);
    const y = Math.round(height * 0.62);
    await this.driver.execute('mobile: clickGesture', { x, y });
    console.log(`[hotelCard] тап по области номера (${x},${y})`);
    return `tap@(${x},${y})`;
  }

  /**
   * @returns {Promise<string | null>}
   */
  async tapReviewStar() {
    await this.scrollUntilText('отзыв', 6);

    for (const selector of this.elements.reviewStar) {
      if (await this.isDisplayed(selector, 2000)) {
        await this.click(selector);
        return selector;
      }
    }

    const { width, height } = await this.driver.getWindowRect();
    const x = Math.round(width * 0.35);
    const y = Math.round(height * 0.38);
    await this.driver.execute('mobile: clickGesture', { x, y });
    return `tap@(${x},${y})`;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async scrollAmenityTagsToAll() {
    await this.scrollUntilText('удобств', 8);

    for (let i = 0; i < 5; i += 1) {
      if (await this.isDisplayed(this.elements.allAmenities, 500)) {
        return true;
      }

      await swipeLeft(this.driver, { startX: 0.85, endX: 0.15, y: 0.48, duration: 500 });
      await idlePause(this.driver, 300);
    }

    return this.isDisplayed(this.elements.allAmenities, 2000);
  }

  /**
   * @returns {Promise<string>}
   */
  async tapFavoriteOnce() {
    const element = await this._favoriteElement();
    if (!element) {
      throw new Error('Кнопка избранного не найдена');
    }

    await element.click();
    await idlePause(this.driver, 500);
    return await this._favoriteState();
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isShareVisible() {
    if ((await this._anyDisplayed(this.elements.shareButton, 1500)) !== null) {
      return true;
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    return source.includes('поделиться') || source.includes('share');
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isFavoriteVisible() {
    if ((await this._anyDisplayed(this.elements.favoriteButton, 1500)) !== null) {
      return true;
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    return source.includes('избран') || source.includes('favorite');
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isFoundOffersSelectedCardVisible() {
    const hasBlock = await this.isDisplayed(this.elements.foundOffers, 2000);
    const hasTag = await this.isDisplayed(this.elements.selectedTag, 2000);
    const hasPrice = await this.isPriceBlockVisible();
    return hasBlock && hasTag && hasPrice;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isNoOffersScreenVisible() {
    return this.isDisplayed(this.elements.noOffersTitle, 2000);
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isFansBlockVisible() {
    if ((await this._anyDisplayed(this.elements.fansBlock, 2000)) !== null) {
      return true;
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    return source.includes('фан') && source.includes('рубл');
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isLoyaltyStatusVisible() {
    if (await this.isDisplayed(this.elements.loyaltyWhatIs, 2000)) {
      return true;
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    return source.includes('что это?') || source.includes('начислен');
  }

  /**
   * @returns {Promise<string | null>}
   */
  async tapLoyaltyStatus() {
    await this.scrollUntilText('Что это?', 8);

    if (await this.isDisplayed(this.elements.loyaltyWhatIs, 2000)) {
      await this.click(this.elements.loyaltyWhatIs);
      console.log('[hotelCard] тап по статусу ПЛ');
      return this.elements.loyaltyWhatIs;
    }

    const { width, height } = await this.driver.getWindowRect();
    const x = Math.round(width * 0.5);
    const y = Math.round(height * 0.72);
    await this.driver.execute('mobile: clickGesture', { x, y });
    console.log(`[hotelCard] тап по блоку ПЛ (${x},${y})`);
    return `tap@(${x},${y})`;
  }

  async dismissLoyaltyModal() {
    await this.driver.pressKeyCode(4);
    await idlePause(this.driver, 500);
    console.log('[hotelCard] закрыто модальное окно ПЛ');
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isLoyaltyModalVisible() {
    const source = (await this.driver.getPageSource()).toLowerCase();
    return (
      source.includes('уровн') ||
      source.includes('программ') ||
      source.includes('лояльност')
    );
  }

  /**
   * @param {import('./search-results.screen.js').SearchResultsScreen} searchResults
   * @param {string} hotelName
   */
  async returnFromResults(searchResults, hotelName) {
    await searchResults.waitForHotelInResults(hotelName, 60000);
    await searchResults.tapHotelCard(hotelName);
    await this.waitForHotelNamed(hotelName, 60000);
  }
}
