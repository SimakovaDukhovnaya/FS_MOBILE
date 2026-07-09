import { tapCoordinateSets } from '../../config/tap-coordinates.js';
import { tapAtPixel, swipeDown, swipeUp } from '../../helpers/gestures.js';
import { ratioPoints } from '../../helpers/tap-fallbacks.js';
import { waitForState } from '../../helpers/wait-for-state.js';
import { idlePause, uiPause } from '../../helpers/visual.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Экран «Данные туристов» при бронировании тура.
 */
export class TouristDataScreen extends BaseScreen {
  constructor() {
    super();
    /** Инвиз/серый overlay — только при первом входе на «Данные туристов». */
    this._firstEntryOverlayHandled = false;
  }

  get elements() {
    return {
      closeButton: [
        '~close',
        '~closeButton',
        '~arrowBack',
        'android=new UiSelector().descriptionContains("close")',
      ],
      title: 'android=new UiSelector().text("Данные туристов")',
      titleContains: 'android=new UiSelector().textContains("Данные туристов")',
      tabOnline: 'android=new UiSelector().text("Онлайн")',
      tabOffice: 'android=new UiSelector().text("В офисе")',
      orderDetailsLink: [
        'android=new UiSelector().text("Подробнее о заказе")',
        'android=new UiSelector().textContains("Подробнее о заказе")',
      ],
      orderDetailsTitle: [
        'android=new UiSelector().text("Детали бронирования")',
        'android=new UiSelector().textContains("Детали бронирования")',
      ],
      orderDetailsCost: 'android=new UiSelector().text("Стоимость")',
      orderDetailsIncluded: 'android=new UiSelector().textContains("В тур включено")',
      orderDetailsHotel: 'android=new UiSelector().text("Отель")',
      orderDetailsHide: [
        'android=new UiSelector().text("Скрыть детали")',
        'android=new UiSelector().textContains("Скрыть детали")',
      ],
      orderSummaryNights: 'android=new UiSelector().textContains("ноч")',
      orderSummaryCompactDates: [
        'android=new UiSelector().textContains("с 1 —")',
        'android=new UiSelector().textContains("с 1")',
      ],
      lastName: 'android=new UiSelector().textContains("Фамилия")',
      firstName: 'android=new UiSelector().textContains("Имя")',
      birthDate: 'android=new UiSelector().textContains("Дата рождения")',
      passport: 'android=new UiSelector().textContains("Паспорт")',
      adultLabel: 'android=new UiSelector().textContains("Взрослый")',
      adult1Title: [
        'android=new UiSelector().text("Взрослый 1")',
        'android=new UiSelector().textContains("Взрослый 1")',
      ],
      documentUploadTitle: [
        'android=new UiSelector().textContains("Загрузите скан или фото")',
        'android=new UiSelector().textContains("скан или фото документа")',
      ],
      documentUploadButton: [
        'android=new UiSelector().textContains("Загрузите фото документа")',
        'android=new UiSelector().textContains("фото документа")',
      ],
      childLabel: 'android=new UiSelector().textContains("Ребёнок")',
      childLabelAlt: 'android=new UiSelector().textContains("Ребенок")',
      touristBlock: 'android=new UiSelector().textContains("Турист")',
      continueButton: [
        'android=new UiSelector().text("Продолжить")',
        'android=new UiSelector().text("Далее")',
        'android=new UiSelector().textContains("Продолжить")',
      ],
      favoriteModalTitle: [
        'android=new UiSelector().textContains("Добавьте понравившийся тур")',
        'android=new UiSelector().textContains("в Избранное")',
      ],
      favoriteModalAddButton: [
        'android=new UiSelector().text("Добавить в Избранное")',
        'android=new UiSelector().textContains("Добавить в Избранное")',
      ],
      favoriteModalCancel: [
        'android=new UiSelector().text("Отмена")',
        'android=new UiSelector().text("Отменить")',
        'android=new UiSelector().textContains("Отмен")',
      ],
      loader: 'android=new UiSelector().className("android.widget.ProgressBar")',
      tourBuyerLabel: [
        'android=new UiSelector().textContains("Является покупателем тура")',
        'android=new UiSelector().textContains("покупателем тура")',
      ],
      separateTourBuyerTitle: [
        'android=new UiSelector().text("Покупатель тура")',
        'android=new UiSelector().textContains("Покупатель тура")',
      ],
      changeContactLink: [
        'android=new UiSelector().textContains("Изменить номер или e-mail")',
        'android=new UiSelector().textContains("Изменить номер")',
      ],
      emailLabel: [
        'android=new UiSelector().textContains("e-mail")',
        'android=new UiSelector().textContains("E-mail")',
        'android=new UiSelector().textContains("Email")',
      ],
      phoneLabel: [
        'android=new UiSelector().textContains("Телефон")',
        'android=new UiSelector().textContains("телефон")',
      ],
      adult2Title: [
        'android=new UiSelector().text("Взрослый 2")',
        'android=new UiSelector().textContains("Взрослый 2")',
      ],
      infantTitle: [
        'android=new UiSelector().text("Младенец")',
        'android=new UiSelector().textContains("Младенец")',
      ],
      residenceAddress: ['android=new UiSelector().textContains("Адрес проживания")'],
      documentType: ['android=new UiSelector().textContains("Тип документа")'],
      documentSeries: ['android=new UiSelector().textContains("Серия")'],
      documentNumber: ['android=new UiSelector().textContains("Номер")'],
      improveTrip: [
        'android=new UiSelector().textContains("Улучшить свою поездку")',
        'android=new UiSelector().textContains("Улучшить")',
      ],
      useBonuses: [
        'android=new UiSelector().textContains("Использовать бонусы")',
        'android=new UiSelector().textContains("бонус")',
      ],
      promocodeBlock: [
        'android=new UiSelector().text("Промокод")',
        'android=new UiSelector().textContains("Промокод")',
      ],
      totalLabel: [
        'android=new UiSelector().text("Итого")',
        'android=new UiSelector().textContains("Итого")',
      ],
      toPayLabel: [
        'android=new UiSelector().textContains("К оплате")',
        'android=new UiSelector().textContains("к оплате")',
      ],
      extrasScreenMarker: [
        'android=new UiSelector().textContains("дополнительн")',
        'android=new UiSelector().textContains("Дополнительн")',
      ],
      editText: 'android=new UiSelector().className("android.widget.EditText")',
    };
  }

  /**
   * @param {string | string[]} selector
   * @param {number} [timeout]
   * @returns {Promise<boolean>}
   */
  async _anySelectorDisplayed(selector, timeout = 2000) {
    const selectors = Array.isArray(selector) ? selector : [selector];
    return (await this._anyDisplayed(selectors, timeout)) !== null;
  }

  /**
   * @returns {Promise<{ title: boolean, closeButton: boolean, tabOnline: boolean, tabOffice: boolean }>}
   */
  async getHeaderState() {
    return {
      title:
        (await this.isDisplayed(this.elements.title, 1500)) ||
        (await this.isDisplayed(this.elements.titleContains, 1500)),
      closeButton: await this._anySelectorDisplayed(this.elements.closeButton, 2000),
      tabOnline: await this.isDisplayed(this.elements.tabOnline, 2000),
      tabOffice: await this.isDisplayed(this.elements.tabOffice, 2000),
    };
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isHeaderFullyVisible() {
    const header = await this.getHeaderState();
    return header.title && header.closeButton && header.tabOnline && header.tabOffice;
  }

  /**
   * Экран «Выберите перелёт» или кнопка proceed — значит «Данные туристов» ещё не открыты.
   *
   * @returns {Promise<boolean>}
   */
  async isConflictingFlightScreen() {
    const hasExactTitle = await this.isDisplayed(this.elements.title, 800);
    const hasTabOnline = await this.isDisplayed(this.elements.tabOnline, 800);
    if (hasExactTitle && hasTabOnline) {
      return false;
    }

    if (await this.hasTouristDataInPageSource()) {
      return false;
    }

    const { FlightSelectScreen } = await import('./flight-select.screen.js');
    const flightSelect = new FlightSelectScreen();

    return (await flightSelect.isFlightScreen()) || (await flightSelect.isProceedVisible());
  }

  /**
   * Fallback через page source, если a11y ещё не отдал элементы.
   *
   * @returns {Promise<boolean>}
   */
  async hasTouristDataInPageSource() {
    if (await this.isConflictingFlightScreen()) {
      return false;
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    return source.includes('данные туристов') && source.includes('онлайн');
  }

  /**
   * Реальный экран «Данные туристов» (не кнопка proceed и не «Выберите перелёт»).
   *
   * @returns {Promise<boolean>}
   */
  async hasTouristDataScreenMarkers() {
    if (await this.isConflictingFlightScreen()) {
      return false;
    }

    const hasExactTitle = await this.isDisplayed(this.elements.title, 1500);
    const hasTabOnline = await this.isDisplayed(this.elements.tabOnline, 1500);

    if (hasExactTitle && hasTabOnline) {
      return true;
    }

    return await this.hasTouristDataInPageSource();
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isOpened() {
    return await this.hasTouristDataScreenMarkers();
  }

  /**
   * Затемнённый или невидимый overlay блокирует форму (шапка в a11y может быть видна).
   *
   * @returns {Promise<boolean>}
   */
  async isOnboardingOverlayBlocking() {
    if (!(await this.isOpened())) {
      return false;
    }

    if (await this.isFavoriteModalVisible()) {
      return false;
    }

    if (await this.isOrderDetailsExpanded()) {
      return false;
    }

    const hasAdult = await this.isDisplayed(this.elements.adultLabel, 1500);
    const hasFirstName = await this.isDisplayed(this.elements.firstName, 1500);

    return !hasAdult && !hasFirstName;
  }

  /**
   * Нужен тап по экрану — форма ещё недоступна (серый или невидимый overlay).
   *
   * @returns {Promise<boolean>}
   */
  async _needsOverlayWake() {
    if (await this.isFavoriteModalVisible()) {
      return false;
    }

    if (await this.isOrderDetailsExpanded()) {
      return false;
    }

    return !(await this.isOnTouristDataForm());
  }

  /**
   * Один тап по экрану — «разбудить» overlay (инвиз или затемнённый).
   *
   * @returns {Promise<string>}
   */
  async _tapOverlayWakePoint() {
    const points = await ratioPoints(this.driver, tapCoordinateSets.touristDataDismissOverlay.ratios);
    const point = points[0];
    await tapAtPixel(this.driver, point.x, point.y);
    console.log(
      `[touristData] wake tap @(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`,
    );
    return `tap@(${point.x},${point.y})`;
  }

  /**
   * Тап по экрану — закрыть overlay (серый онбординг или невидимый слой).
   *
   * @returns {Promise<string | null>}
   */
  async dismissOnboardingOverlay() {
    if (this._firstEntryOverlayHandled) {
      return null;
    }

    if (await this.isConflictingFlightScreen()) {
      console.warn('[touristData] overlay пропущен — всё ещё экран «Выберите перелёт»');
      return null;
    }

    if (!(await this.isOpened())) {
      return null;
    }

    if (!(await this._needsOverlayWake())) {
      this._firstEntryOverlayHandled = true;
      return null;
    }

    await uiPause(this.driver, 'тап по экрану — закрыть overlay на «Данные туристов»');

    const points = await ratioPoints(this.driver, tapCoordinateSets.touristDataDismissOverlay.ratios);

    for (const point of points) {
      await tapAtPixel(this.driver, point.x, point.y);

      try {
        await waitForState(this.driver, async () => !(await this._needsOverlayWake()), {
          timeout: 5000,
          interval: 400,
          label: 'доступности формы после закрытия overlay',
        });
        this._firstEntryOverlayHandled = true;
        console.log(
          `[touristData] overlay закрыт @(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`,
        );
        return `tap@(${point.x},${point.y})`;
      } catch {
        // следующая точка
      }
    }

    console.warn('[touristData] overlay: форма всё ещё недоступна после тапов');
    return null;
  }

  /**
   * Повторный вход на «Данные туристов» (шаги 7, 11…) — без overlay, короткое ожидание формы.
   *
   * @param {number} [timeout]
   */
  async waitForFormAfterReturn(timeout = 45000) {
    await this.driver.waitUntil(
      async () => (await this.isOpened()) && (await this.isOnTouristDataForm()),
      {
        timeout,
        interval: 600,
        timeoutMsg: 'После повторного proceed форма «Данные туристов» не стала доступна',
      },
    );
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isOrderDetailsExpanded() {
    if (await this._anySelectorDisplayed(this.elements.orderDetailsTitle, 1500)) {
      return true;
    }

    if (await this._anySelectorDisplayed(this.elements.orderDetailsHide, 1500)) {
      return true;
    }

    const hasCost = await this.isDisplayed(this.elements.orderDetailsCost, 1000);
    const hasIncluded = await this.isDisplayed(this.elements.orderDetailsIncluded, 1000);
    if (hasCost && hasIncluded) {
      return true;
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    return (
      source.includes('детали бронирования') &&
      (source.includes('скрыть детали') || source.includes('в тур включено'))
    );
  }

  /**
   * @returns {Promise<string>}
   */
  async tapOrderDetails() {
    await uiPause(this.driver, '«Подробнее о заказе»');

    const selector = await this._anyDisplayed(this.elements.orderDetailsLink, 5000);
    if (selector) {
      await this.click(selector);
    } else {
      const points = await ratioPoints(this.driver, tapCoordinateSets.touristDataOrderDetailsLink.ratios);

      for (const point of points) {
        await tapAtPixel(this.driver, point.x, point.y);
        await idlePause(this.driver, 800);

        if (await this.isOrderDetailsExpanded()) {
          console.log(
            `[touristData] «Подробнее о заказе» @(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`,
          );
          return `tap@(${point.x},${point.y})`;
        }
      }

      throw new Error('Ссылка «Подробнее о заказе» не нажата — детали не раскрылись');
    }

    await this.driver.waitUntil(async () => this.isOrderDetailsExpanded(), {
      timeout: 10000,
      interval: 500,
      timeoutMsg: 'Блок «Детали бронирования» не раскрылся после «Подробнее о заказе»',
    });

    console.log('[touristData] «Подробнее о заказе» — детали раскрыты');
    return selector;
  }

  /**
   * @returns {Promise<string>}
   */
  async tapHideOrderDetails() {
    const selector = await this._anyDisplayed(this.elements.orderDetailsHide, 5000);
    if (selector) {
      await this.click(selector);
      console.log('[touristData] «Скрыть детали»');
      return selector;
    }

    throw new Error('Кнопка «Скрыть детали» не найдена');
  }

  /**
   * Экран заполнения данных туриста (не «Детали бронирования»).
   *
   * @returns {Promise<boolean>}
   */
  async isOnTouristDataForm() {
    if (await this.isConflictingFlightScreen()) {
      return false;
    }

    if (await this.isFavoriteModalVisible()) {
      return false;
    }

    if (await this.isOrderDetailsExpanded()) {
      return false;
    }

    const hasTitle = await this.isDisplayed(this.elements.title, 2000);
    if (!hasTitle) {
      return false;
    }

    const hasFormMarker =
      (await this._anyDisplayed(this.elements.orderDetailsLink, 1500)) !== null ||
      (await this.isDisplayed(this.elements.adultLabel, 1500));

    return hasFormMarker;
  }

  /**
   * Крестик в шапке «Детали бронирования» → возврат к форме «Данные туристов».
   *
   * @returns {Promise<string>}
   */
  async tapCloseFromOrderDetails() {
    if (!(await this.isOrderDetailsExpanded())) {
      throw new Error('Ожидался экран «Детали бронирования» перед тапом по крестику');
    }

    await uiPause(this.driver, 'крестик — возврат к «Данные туристов»');

    const selector = await this._anyDisplayed(this.elements.closeButton, 3000);
    if (selector) {
      await this.click(selector);
    } else {
      const points = await ratioPoints(this.driver, tapCoordinateSets.touristDataCloseButton.ratios);

      for (const point of points) {
        await tapAtPixel(this.driver, point.x, point.y);
        await idlePause(this.driver, 800);

        if (await this.isOnTouristDataForm()) {
          console.log(
            `[touristData] крестик @(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`,
          );
          return `tap@(${point.x},${point.y})`;
        }
      }

      throw new Error('Крестик не нажат — форма «Данные туристов» не открылась');
    }

    await this.driver.waitUntil(async () => this.isOnTouristDataForm(), {
      timeout: 10000,
      interval: 500,
      timeoutMsg: 'После крестика не вернулись к экрану заполнения данных туриста',
    });

    console.log('[touristData] возврат к форме «Данные туристов»');
    return selector;
  }

  /**
   * Блок заказа в развёрнутом формате (карточка с «7 ночей» и т.п.).
   * Скролл вниз схлопывает, скролл вверх снова разворачивает.
   *
   * @returns {Promise<boolean>}
   */
  async isOrderSummaryExpanded() {
    return await this.isDisplayed(this.elements.orderSummaryNights, 1500);
  }

  /**
   * Блок заказа схлопнут в компактную полоску под шапкой.
   *
   * @returns {Promise<boolean>}
   */
  async isOrderSummaryCompact() {
    if (await this.isOrderSummaryExpanded()) {
      return false;
    }

    const hasLink = (await this._anyDisplayed(this.elements.orderDetailsLink, 1500)) !== null;
    const hasCompactDates =
      (await this._anyDisplayed(this.elements.orderSummaryCompactDates, 1500)) !== null;
    const hasFormFields = await this.isDisplayed(this.elements.firstName, 1500);

    return hasLink && (hasCompactDates || hasFormFields);
  }

  /**
   * Скролл вниз — блок деталей заказа схлопывается.
   *
   * @returns {Promise<{ x: number, yStart: number, yEnd: number }>}
   */
  async scrollDownToCollapseOrderSummary() {
    await uiPause(this.driver, 'скролл вниз — схлопнуть блок заказа');

    let swipe = await swipeUp(this.driver, { startY: 0.72, endY: 0.32, duration: 450 });
    await idlePause(this.driver, 600);

    if (!(await this.isOrderSummaryCompact())) {
      swipe = await swipeUp(this.driver, { startY: 0.65, endY: 0.28, duration: 400 });
      await idlePause(this.driver, 500);
    }

    await this.driver.waitUntil(async () => this.isOrderSummaryCompact(), {
      timeout: 8000,
      interval: 400,
      timeoutMsg: 'Блок заказа не схлопнулся после скролла вниз',
    });

    console.log('[touristData] блок заказа схлопнут');
    return swipe;
  }

  /**
   * Скролл вверх (к началу) — блок заказа снова разворачивается.
   *
   * @returns {Promise<{ x: number, yStart: number, yEnd: number }>}
   */
  async scrollUpToExpandOrderSummary() {
    await uiPause(this.driver, 'скролл вверх — развернуть блок заказа');

    let swipe = await swipeDown(this.driver, { startY: 0.32, endY: 0.72, duration: 450 });
    await idlePause(this.driver, 600);

    if (!(await this.isOrderSummaryExpanded())) {
      swipe = await swipeDown(this.driver, { startY: 0.28, endY: 0.78, duration: 400 });
      await idlePause(this.driver, 500);
    }

    await this.driver.waitUntil(async () => this.isOrderSummaryExpanded(), {
      timeout: 8000,
      interval: 400,
      timeoutMsg: 'Блок заказа не развернулся после скролла вверх',
    });

    console.log('[touristData] блок заказа развёрнут');
    return swipe;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isFavoriteModalVisible() {
    if (await this._anySelectorDisplayed(this.elements.favoriteModalAddButton, 2000)) {
      return true;
    }

    if (await this._anySelectorDisplayed(this.elements.favoriteModalTitle, 1500)) {
      return true;
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    return (
      source.includes('добавьте понравившийся тур') ||
      (source.includes('избранное') && source.includes('понравился этот тур'))
    );
  }

  /**
   * Крестик на экране «Данные туристов» → модалка «Добавить в Избранное».
   *
   * @returns {Promise<string>}
   */
  async tapCloseScreenButton() {
    if (!(await this.isOnTouristDataForm())) {
      throw new Error('Ожидался экран заполнения «Данные туристов»');
    }

    await uiPause(this.driver, 'крестик — закрыть экран «Данные туристов»');
    const tap = await this._tapCloseButton();

    await this.driver.waitUntil(async () => this.isFavoriteModalVisible(), {
      timeout: 10000,
      interval: 500,
      timeoutMsg: 'Модалка «Добавить в Избранное» не открылась',
    });

    console.log('[touristData] модалка «Избранное» открыта');
    return tap;
  }

  /**
   * Крестик после добавления в избранное → сразу «Выбор перелёта», без модалки.
   *
   * @returns {Promise<string>}
   */
  async tapCloseScreenButtonToFlight() {
    if (!(await this.isOnTouristDataForm())) {
      throw new Error('Ожидался экран заполнения «Данные туристов»');
    }

    await uiPause(this.driver, 'крестик — выход на «Выбор перелёта» без модалки');

    const { FlightSelectScreen } = await import('./flight-select.screen.js');
    const flightSelect = new FlightSelectScreen();
    const tap = await this._tapCloseButton();

    await this.driver.waitUntil(
      async () => !(await this.isFavoriteModalVisible()) && (await flightSelect.isFlightScreen()),
      {
        timeout: 15000,
        interval: 500,
        timeoutMsg:
          'После крестика не вернулись на «Выбор перелёта» — модалка избранного не должна показываться',
      },
    );

    console.log('[touristData] возврат на «Выбор перелёта» без модалки избранного');
    return tap;
  }

  /**
   * @returns {Promise<{ adultBlock: boolean, documentUpload: boolean }>}
   */
  async getAdult1BlockState() {
    const adultBlock =
      (await this._anySelectorDisplayed(this.elements.adult1Title, 2000)) ||
      (await this.isDisplayed(this.elements.adultLabel, 1500));

    const documentUpload =
      (await this._anySelectorDisplayed(this.elements.documentUploadTitle, 2000)) ||
      (await this._anySelectorDisplayed(this.elements.documentUploadButton, 2000));

    if (adultBlock && documentUpload) {
      return { adultBlock: true, documentUpload: true };
    }

    const source = (await this.driver.getPageSource()).toLowerCase();
    return {
      adultBlock: adultBlock || source.includes('взрослый 1'),
      documentUpload:
        documentUpload ||
        (source.includes('загрузите скан') && source.includes('фото документа')),
    };
  }

  /**
   * Закрыть модалку «Избранное» без выхода с формы (шаг 7 и повторный вход).
   * «Отмена» здесь не используем — она возвращает на «Выбор перелёта».
   *
   * @returns {Promise<string | null>}
   */
  async dismissFavoriteModalKeepForm() {
    if (!(await this.isFavoriteModalVisible())) {
      return null;
    }

    await uiPause(this.driver, 'закрыть модалку «Избранное» — остаёмся на форме');

    await this.driver.pressKeyCode(4);
    await idlePause(this.driver, 800);

    if (!(await this.isFavoriteModalVisible()) && (await this.isOnTouristDataForm())) {
      console.log('[touristData] модалка «Избранное» закрыта (Back)');
      return 'back';
    }

    const points = await ratioPoints(this.driver, tapCoordinateSets.favoriteModalScrimDismiss.ratios);
    for (const point of points) {
      await tapAtPixel(this.driver, point.x, point.y);
      await idlePause(this.driver, 800);

      if (!(await this.isFavoriteModalVisible()) && (await this.isOnTouristDataForm())) {
        console.log(
          `[touristData] модалка «Избранное» закрыта @(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`,
        );
        return `scrim@(${point.x},${point.y})`;
      }
    }

    return null;
  }

  /**
   * «Отмена» в модалке «Избранное» → закрытие модалки, возврат на «Выбор перелёта».
   *
   * @returns {Promise<string>}
   */
  async tapFavoriteModalCancel() {
    if (!(await this.isFavoriteModalVisible())) {
      throw new Error('Ожидалась модалка «Избранное» перед тапом «Отмена»');
    }

    await uiPause(this.driver, '«Отмена» в модалке избранного');

    const { FlightSelectScreen } = await import('./flight-select.screen.js');
    const flightSelect = new FlightSelectScreen();

    const isOnFlightSelect = async () =>
      !(await this.isFavoriteModalVisible()) && (await flightSelect.isFlightScreen());

    const selector = await this._anyDisplayed(this.elements.favoriteModalCancel, 5000);
    if (selector) {
      await this.click(selector);
    } else {
      const points = await ratioPoints(this.driver, tapCoordinateSets.favoriteModalCancel.ratios);

      for (const point of points) {
        await tapAtPixel(this.driver, point.x, point.y);
        await idlePause(this.driver, 800);

        if (await isOnFlightSelect()) {
          console.log(
            `[touristData] «Отмена» @(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`,
          );
          return `tap@(${point.x},${point.y})`;
        }
      }

      throw new Error('Кнопка «Отмена» в модалке избранного не найдена');
    }

    await this.driver.waitUntil(isOnFlightSelect, {
      timeout: 15000,
      interval: 500,
      timeoutMsg: 'После «Отмена» модалка не закрылась или не вернулись на «Выбор перелёта»',
    });

    console.log('[touristData] модалка «Избранное» закрыта — возврат на «Выбор перелёта»');
    return selector;
  }

  /**
   * Жёлтая кнопка «Добавить в Избранное» — не заголовок модалки и не «Отмена».
   *
   * @returns {Promise<import('webdriverio').ChainablePromiseElement | null>}
   */
  async _findFavoriteModalAddButton() {
    const { height } = await this.driver.getWindowRect();
    const minY = Math.round(height * 0.72);
    const maxY = Math.round(height * 0.9);

    const candidates = await this.driver.$$(
      'android=new UiSelector().text("Добавить в Избранное")',
    );

    /** @type {{ element: import('webdriverio').ChainablePromiseElement, y: number, h: number } | null} */
    let best = null;

    for (const element of candidates) {
      if (!(await element.isDisplayed().catch(() => false))) {
        continue;
      }

      const text = ((await element.getText().catch(() => '')) || '').trim();
      if (text !== 'Добавить в Избранное') {
        continue;
      }

      const location = await element.getLocation();
      const size = await element.getSize();

      if (location.y < minY || location.y > maxY) {
        continue;
      }

      if (!best || size.height > best.h || location.y > best.y) {
        best = { element, y: location.y, h: size.height };
      }
    }

    return best?.element ?? null;
  }

  /**
   * @param {() => Promise<boolean>} isSuccess
   * @param {number} x
   * @param {number} y
   * @returns {Promise<string | null>}
   */
  async _tapFavoriteModalCoordsAndWait(isSuccess, x, y) {
    await tapAtPixel(this.driver, x, y);

    try {
      await this.driver.waitUntil(isSuccess, {
        timeout: 20000,
        interval: 500,
        timeoutMsg: 'После «Добавить в Избранное» не вернулись на «Выбор перелёта»',
      });
      return `tap@(${x},${y})`;
    } catch {
      return null;
    }
  }

  /**
   * «Добавить в Избранное» → тур в избранном, возврат на «Выбор перелёта».
   *
   * @returns {Promise<string>}
   */
  async tapFavoriteModalAdd() {
    if (!(await this.isFavoriteModalVisible())) {
      throw new Error('Ожидалась модалка «Избранное» перед тапом «Добавить в Избранное»');
    }

    await uiPause(this.driver, '«Добавить в Избранное»');

    const { FlightSelectScreen } = await import('./flight-select.screen.js');
    const flightSelect = new FlightSelectScreen();

    const isOnFlightSelect = async () =>
      !(await this.isFavoriteModalVisible()) && (await flightSelect.isFlightScreen());

    const addButton = await this._findFavoriteModalAddButton();
    if (addButton) {
      const location = await addButton.getLocation();
      const size = await addButton.getSize();
      const x = location.x + Math.round(size.width / 2);
      const y = location.y + Math.round(size.height / 2);

      const tap = await this._tapFavoriteModalCoordsAndWait(isOnFlightSelect, x, y);
      if (tap) {
        console.log(`[touristData] «Добавить в Избранное» ${tap} — экран перелёта`);
        return tap;
      }
    }

    const points = await ratioPoints(this.driver, tapCoordinateSets.favoriteModalAdd.ratios);

    for (const point of points) {
      console.log(`[touristData] тап «Добавить в Избранное» @(${point.x},${point.y})`);
      const tap = await this._tapFavoriteModalCoordsAndWait(isOnFlightSelect, point.x, point.y);

      if (tap) {
        console.log(
          `[touristData] «Добавить в Избранное» ${tap}${point.note ? ` — ${point.note}` : ''}`,
        );
        return tap;
      }

      console.log(`[touristData] @(${point.x},${point.y}) — не попали в кнопку, следующая точка`);
    }

    throw new Error('Кнопка «Добавить в Избранное» не нажата — экран перелёта не открылся');
  }

  /**
   * @returns {Promise<string>}
   */
  async _tapCloseButton() {
    const selector = await this._anyDisplayed(this.elements.closeButton, 3000);
    if (selector) {
      await this.click(selector);
      return selector;
    }

    for (const point of await ratioPoints(this.driver, tapCoordinateSets.touristDataCloseButton.ratios)) {
      await tapAtPixel(this.driver, point.x, point.y);
      await idlePause(this.driver, 800);
      console.log(
        `[touristData] крестик @(${point.x},${point.y})${point.note ? ` — ${point.note}` : ''}`,
      );
      return `tap@(${point.x},${point.y})`;
    }

    throw new Error('Крестик не нажат');
  }

  /**
   * Экран открыт и форма доступна для взаимодействия.
   *
   * @param {number} [timeout]
   */
  async waitForFormReady(timeout = 60000) {
    const loader = await this.$(this.elements.loader);
    try {
      if (await loader.isDisplayed().catch(() => false)) {
        await loader.waitForDisplayed({ reverse: true, timeout: Math.min(timeout, 30000) });
      }
    } catch {
      // без лоадера
    }

    await waitForState(
      this.driver,
      async () => {
        if (await this.isConflictingFlightScreen()) {
          throw new Error(
            'Ожидался экран «Данные туристов», но открыт «Выберите перелёт» — proceed не выполнен',
          );
        }

        return (await this.isOpened()) && (await this.isOnTouristDataForm());
      },
      {
        timeout,
        interval: 500,
        label: 'готовности формы «Данные туристов»',
      },
    );

    console.log('[touristData] форма «Данные туристов» доступна');
  }

  /**
   * @param {number} [timeout]
   * @deprecated используйте waitForFormReady
   */
  async waitForOpened(timeout = 60000) {
    await this.waitForFormReady(timeout);
    await this.dismissOnboardingOverlay();
    console.log('[touristData] экран «Данные туристов» открыт');
  }

  /**
   * @returns {Promise<number>}
   */
  async countFieldLabels(selector) {
    const elements = await this.driver.$$(selector);
    let count = 0;

    for (const element of elements) {
      if (await element.isDisplayed().catch(() => false)) {
        count += 1;
      }
    }

    return count;
  }

  /**
   * @returns {Promise<{ adults: number, children: number, tourists: number, lastNames: number }>}
   */
  async countTouristBlocks() {
    const adults = await this.countFieldLabels(this.elements.adultLabel);
    const children =
      (await this.countFieldLabels(this.elements.childLabel)) +
      (await this.countFieldLabels(this.elements.childLabelAlt));
    const tourists = await this.countFieldLabels(this.elements.touristBlock);
    const lastNames = await this.countFieldLabels(this.elements.lastName);

    return { adults, children, tourists, lastNames };
  }

  /**
   * @returns {Promise<boolean>}
   */
  async hasRequiredFields() {
    const lastNames = await this.countFieldLabels(this.elements.lastName);
    const firstNames = await this.countFieldLabels(this.elements.firstName);
    return lastNames > 0 && firstNames > 0;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isContinueVisible() {
    return (await this._anyDisplayed(this.elements.continueButton, 3000)) !== null;
  }

  /**
   * @param {string[]} selectors
   * @param {number} [timeout]
   * @returns {Promise<string | null>}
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
   * @returns {Promise<string>}
   */
  async tapBack() {
    const selector = await this._anyDisplayed(this.elements.closeButton, 3000);
    if (selector) {
      await this.click(selector);
      return selector;
    }

    await this.driver.pressKeyCode(4);
    await idlePause(this.driver, 500);
    return 'keyBack';
  }

  /**
   * @param {string} text
   * @param {number} [maxSwipes]
   * @returns {Promise<boolean>}
   */
  async scrollToTextContains(text, maxSwipes = 12) {
    const selector = `android=new UiSelector().textContains("${text}")`;

    for (let i = 0; i < maxSwipes; i += 1) {
      if (await this.isDisplayed(selector, 700)) {
        return true;
      }

      await swipeUp(this.driver, { startY: 0.74, endY: 0.34, duration: 500 });
      await idlePause(this.driver, 350);
    }

    return (await this.driver.getPageSource()).includes(text);
  }

  /**
   * @param {string} startMarker
   * @param {string} [endMarker]
   * @returns {Promise<string>}
   */
  async _pageSourceSectionBetween(startMarker, endMarker) {
    const source = await this.driver.getPageSource();
    const startIdx = source.indexOf(startMarker);
    if (startIdx < 0) {
      return '';
    }

    if (!endMarker) {
      return source.slice(startIdx, startIdx + 4000);
    }

    const endIdx = source.indexOf(endMarker, startIdx + startMarker.length);
    if (endIdx < 0) {
      return source.slice(startIdx);
    }

    return source.slice(startIdx, endIdx);
  }

  /**
   * @returns {Promise<boolean>}
   */
  async _isTourBuyerCheckboxCheckedInSource() {
    const source = await this.driver.getPageSource();
    const marker = 'Является покупателем тура';
    const idx = source.indexOf(marker);
    if (idx < 0) {
      return source.toLowerCase().includes('checked="true"');
    }

    const slice = source.slice(Math.max(0, idx - 2500), idx + marker.length + 800);
    return slice.includes('checked="true"') || slice.includes('selected="true"');
  }

  /**
   * @returns {Promise<{ visible: boolean, checked: boolean }>}
   */
  async getTourBuyerCheckboxState() {
    await this.scrollToTextContains('Является покупателем тура');
    const visible = await this._anySelectorDisplayed(this.elements.tourBuyerLabel, 2500);
    const checked = visible ? await this._isTourBuyerCheckboxCheckedInSource() : false;

    return { visible, checked };
  }

  /**
   * @param {number} adultNum
   * @returns {Promise<string>}
   */
  async tapTourBuyerCheckboxNearAdult(adultNum) {
    await this.scrollToTextContains(`Взрослый ${adultNum}`);
    await idlePause(this.driver, 400);

    const titleSelector = `android=new UiSelector().text("Взрослый ${adultNum}")`;
    const title = await this.$(titleSelector);
    const titleVisible = await title.isDisplayed().catch(() => false);

    if (titleVisible) {
      const loc = await title.getLocation();
      const size = await title.getSize();
      const anchorY = loc.y + size.height;
      const labels = await this.driver.$$(this.elements.tourBuyerLabel[0]);

      for (const label of labels) {
        if (!(await label.isDisplayed().catch(() => false))) {
          continue;
        }

        const labelLoc = await label.getLocation();
        if (labelLoc.y >= anchorY - 40 && labelLoc.y < anchorY + 900) {
          await uiPause(this.driver, `чекбокс покупателя — Взрослый ${adultNum}`);
          await label.click();
          return `adult${adultNum}-buyer-label`;
        }
      }
    }

    const selector = await this._anyDisplayed(this.elements.tourBuyerLabel, 3000);
    if (selector) {
      await this.click(selector);
      return selector;
    }

    throw new Error(`Чекбокс «Является покупателем тура» у «Взрослый ${adultNum}» не найден`);
  }

  /**
   * @param {{ separateBlock?: boolean }} [options]
   * @returns {Promise<{ email: boolean, phone: boolean, changeLink: boolean }>}
   */
  async getBuyerContactState(options = {}) {
    if (options.separateBlock) {
      await this.scrollToTextContains('Покупатель тура');
    } else {
      await this.scrollToTextContains('Является покупателем тура');
      await swipeUp(this.driver, { startY: 0.7, endY: 0.4, duration: 400 });
      await idlePause(this.driver, 400);
    }

    const email =
      (await this._anySelectorDisplayed(this.elements.emailLabel, 1500)) !== null ||
      /@/.test(await this.driver.getPageSource());
    const phone =
      (await this._anySelectorDisplayed(this.elements.phoneLabel, 1500)) !== null ||
      /\+7[\d\s()-]{8,}/.test(await this.driver.getPageSource());
    const changeLink =
      (await this._anySelectorDisplayed(this.elements.changeContactLink, 2000)) !== null;

    return { email, phone, changeLink };
  }

  /**
   * @returns {Promise<string>}
   */
  async tapChangeContactLink() {
    await this.scrollToTextContains('Изменить');
    const selector = await this._anyDisplayed(this.elements.changeContactLink, 5000);

    if (!selector) {
      throw new Error('Ссылка «Изменить номер или e-mail» не найдена');
    }

    await this.click(selector);
    return selector;
  }

  /**
   * @param {number} [timeout]
   * @returns {Promise<boolean>}
   */
  async waitForExternalFstravelService(timeout = 20000) {
    const appPackage = process.env.APP_PACKAGE || 'com.tui.fstravel';

    try {
      await this.driver.waitUntil(
        async () => {
          const pkg = await this.driver.getCurrentPackage();
          if (pkg !== appPackage) {
            return true;
          }

          const source = (await this.driver.getPageSource()).toLowerCase();
          return source.includes('fstravel.com') || source.includes('fstravel');
        },
        { timeout, interval: 800 },
      );
      return true;
    } catch {
      return false;
    }
  }

  /**
   * @returns {Promise<boolean>}
   */
  async returnToTouristDataFormFromExternal() {
    const appPackage = process.env.APP_PACKAGE || 'com.tui.fstravel';

    await this.driver.activateApp(appPackage);
    await idlePause(this.driver, 2000);

    if (!(await this.isOnTouristDataForm())) {
      await this.driver.pressKeyCode(4);
      await idlePause(this.driver, 1000);
    }

    await this.dismissOnboardingOverlay();
    return await this.isOnTouristDataForm();
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isSeparateTourBuyerBlockVisible() {
    await this.scrollToTextContains('Покупатель тура');
    return await this._anySelectorDisplayed(this.elements.separateTourBuyerTitle, 2500);
  }

  /**
   * @param {number} adultNum
   * @returns {Promise<{ buyerContact: boolean, residenceAddress: boolean, documentUpload: boolean, documentFields: boolean }>}
   */
  async getAdultBlockDetails(adultNum) {
    await this.scrollToTextContains(`Взрослый ${adultNum}`);
    const titleSelectors = adultNum === 1 ? this.elements.adult1Title : this.elements.adult2Title;
    const adultTitle = (await this._anySelectorDisplayed(titleSelectors, 2000)) !== null;
    const section = await this._pageSourceSectionBetween(
      `Взрослый ${adultNum}`,
      adultNum === 1 ? 'Взрослый 2' : 'Младенец',
    );

    return {
      adultTitle,
      buyerContact:
        /@/.test(section) &&
        (/телефон/i.test(section) || /\+7/.test(section) || /Изменить номер/.test(section)),
      residenceAddress: /Адрес проживания/.test(section),
      documentUpload: /фото документа|скан или фото/.test(section),
      documentFields:
        /Фамилия/.test(section) ||
        (await this._anySelectorDisplayed(this.elements.documentType, 1000)) !== null ||
        (await this._anySelectorDisplayed(this.elements.documentSeries, 1000)) !== null,
    };
  }

  /**
   * @returns {Promise<{ touristBlock: boolean, documentUpload: boolean, documentFields: boolean }>}
   */
  async getInfantBlockState() {
    await this.scrollToTextContains('Младенец');

    const touristBlock = await this._anySelectorDisplayed(this.elements.infantTitle, 2500);
    const documentUpload =
      (await this._anySelectorDisplayed(this.elements.documentUploadButton, 2000)) ||
      (await this._anySelectorDisplayed(this.elements.documentUploadTitle, 2000));
    const section = await this._pageSourceSectionBetween('Младенец', 'Улучшить');
    const documentFields =
      /Фамилия/.test(section) ||
      (await this._anySelectorDisplayed(this.elements.documentType, 1000)) !== null;

    return { touristBlock, documentUpload, documentFields };
  }

  /**
   * @returns {Promise<boolean>}
   */
  async areDocumentFieldsEditable() {
    const hasType = (await this._anySelectorDisplayed(this.elements.documentType, 1500)) !== null;
    const hasSeries = (await this._anySelectorDisplayed(this.elements.documentSeries, 1500)) !== null;
    const hasNumber = (await this._anySelectorDisplayed(this.elements.documentNumber, 1500)) !== null;
    const hasLastName = await this.isDisplayed(this.elements.lastName, 1500);

    return hasType || hasSeries || hasNumber || hasLastName;
  }

  /**
   * @returns {Promise<string>}
   */
  async tapDocumentUpload() {
    await this.scrollToTextContains('фото документа');
    const selector = await this._anyDisplayed(this.elements.documentUploadButton, 5000);

    if (!selector) {
      throw new Error('Кнопка «Загрузите фото документа» не найдена');
    }

    await this.click(selector);
    return selector;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async waitForDocumentUploadFlow(timeout = 10000) {
    const appPackage = process.env.APP_PACKAGE || 'com.tui.fstravel';

    try {
      await this.driver.waitUntil(
        async () => {
          if (!(await this.isOnTouristDataForm())) {
            return true;
          }

          const source = (await this.driver.getPageSource()).toLowerCase();
          return (
            source.includes('камер') ||
            source.includes('галере') ||
            source.includes('gallery') ||
            source.includes('camera') ||
            source.includes('файл') ||
            source.includes('document')
          );
        },
        { timeout, interval: 600 },
      );
      return true;
    } catch {
      const pkg = await this.driver.getCurrentPackage();
      return pkg !== appPackage || !(await this.isOnTouristDataForm());
    }
  }

  /**
   * @returns {Promise<boolean>}
   */
  async dismissDocumentUploadFlow() {
    for (let i = 0; i < 3; i += 1) {
      if (await this.isOnTouristDataForm()) {
        await this.dismissOnboardingOverlay();
        return true;
      }

      await this.driver.pressKeyCode(4);
      await idlePause(this.driver, 900);
    }

    await this.dismissOnboardingOverlay();
    return await this.isOnTouristDataForm();
  }

  /**
   * @returns {Promise<string>}
   */
  async tapImproveTripBlock() {
    await this.scrollToTextContains('Улучшить');
    const selector = await this._anyDisplayed(this.elements.improveTrip, 5000);

    if (!selector) {
      throw new Error('Блок «Улучшить свою поездку» не найден');
    }

    await this.click(selector);
    return selector;
  }

  /**
   * @param {number} [timeout]
   * @returns {Promise<boolean>}
   */
  async waitForExtrasScreen(timeout = 15000) {
    try {
      await this.driver.waitUntil(
        async () =>
          !(await this.isOnTouristDataForm()) ||
          (await this._anySelectorDisplayed(this.elements.extrasScreenMarker, 1200)),
        { timeout, interval: 600 },
      );
      return !(await this.isOnTouristDataForm()) || (await this._anySelectorDisplayed(this.elements.extrasScreenMarker, 1500));
    } catch {
      return false;
    }
  }

  /**
   * @returns {Promise<boolean>}
   */
  async closeExtrasScreen() {
    await this._tapCloseButton().catch(() => {});
    await idlePause(this.driver, 800);

    if (!(await this.isOnTouristDataForm())) {
      await this.driver.pressKeyCode(4);
      await idlePause(this.driver, 800);
    }

    await this.dismissOnboardingOverlay();
    return await this.isOnTouristDataForm();
  }

  /**
   * @returns {Promise<string>}
   */
  async tapUseBonusesBlock() {
    await this.scrollToTextContains('бонус');
    const selector = await this._anyDisplayed(this.elements.useBonuses, 5000);

    if (!selector) {
      throw new Error('Блок «Использовать бонусы» не найден');
    }

    await this.click(selector);
    return selector;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async closeBonusesBlock() {
    await this.driver.pressKeyCode(4);
    await idlePause(this.driver, 900);

    const points = await ratioPoints(this.driver, tapCoordinateSets.favoriteModalScrimDismiss.ratios);
    for (const point of points) {
      await tapAtPixel(this.driver, point.x, point.y);
      await idlePause(this.driver, 600);

      if (await this.isOnTouristDataForm()) {
        break;
      }
    }

    await this.dismissOnboardingOverlay();
    return await this.isOnTouristDataForm();
  }

  /**
   * @returns {Promise<string>}
   */
  async tapPromocodeBlock() {
    await this.scrollToTextContains('Промокод');
    const selector = await this._anyDisplayed(this.elements.promocodeBlock, 5000);

    if (!selector) {
      throw new Error('Блок «Промокод» не найден');
    }

    await this.click(selector);
    return selector;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async isPromocodeModalVisible() {
    const source = await this.driver.getPageSource();
    return (
      source.includes('Промокод') &&
      (source.includes('android.widget.EditText') || source.includes('Применить'))
    );
  }

  /**
   * @returns {Promise<boolean>}
   */
  async closePromocodeModal() {
    await this.driver.pressKeyCode(4);
    await idlePause(this.driver, 900);

    if (await this.isPromocodeModalVisible()) {
      const points = await ratioPoints(this.driver, tapCoordinateSets.favoriteModalScrimDismiss.ratios);
      for (const point of points) {
        await tapAtPixel(this.driver, point.x, point.y);
        await idlePause(this.driver, 600);
      }
    }

    await this.dismissOnboardingOverlay();
    return await this.isOnTouristDataForm();
  }

  /**
   * @returns {Promise<{ total: boolean, toPay: boolean }>}
   */
  async getCostBlockState() {
    await this.scrollToTextContains('Итого');

    return {
      total: (await this._anySelectorDisplayed(this.elements.totalLabel, 2000)) !== null,
      toPay: (await this._anySelectorDisplayed(this.elements.toPayLabel, 2000)) !== null,
    };
  }

  /**
   * @param {string} anchorText
   * @param {string} labelContains
   * @param {string} value
   * @param {number} [maxBelow]
   * @returns {Promise<boolean>}
   */
  async fillTextFieldBelowAnchor(anchorText, labelContains, value, maxBelow = 1400) {
    await this.scrollToTextContains(anchorText);

    const anchor = await this.$(`android=new UiSelector().textContains("${anchorText}")`);
    if (!(await anchor.isDisplayed().catch(() => false))) {
      return false;
    }

    const anchorLoc = await anchor.getLocation();
    const anchorBottom = anchorLoc.y + (await anchor.getSize()).height;
    const labels = await this.driver.$$(`android=new UiSelector().textContains("${labelContains}")`);
    let targetLabel = null;

    for (const label of labels) {
      if (!(await label.isDisplayed().catch(() => false))) {
        continue;
      }

      const y = (await label.getLocation()).y;
      if (y >= anchorBottom - 20 && y < anchorBottom + maxBelow) {
        targetLabel = label;
        break;
      }
    }

    if (!targetLabel) {
      return false;
    }

    const loc = await targetLabel.getLocation();
    const edits = await this.driver.$$(this.elements.editText);
    let best = null;
    let bestDist = Infinity;

    for (const edit of edits) {
      if (!(await edit.isDisplayed().catch(() => false))) {
        continue;
      }

      const eLoc = await edit.getLocation();
      const dist = Math.abs(eLoc.y - loc.y);

      if (eLoc.y >= loc.y - 30 && dist < bestDist && dist < 250) {
        bestDist = dist;
        best = edit;
      }
    }

    if (!best) {
      return false;
    }

    await best.click();
    await best.clearValue().catch(() => {});
    await best.setValue(value);
    await idlePause(this.driver, 300);
    return true;
  }

  /**
   * @param {string} labelContains
   * @param {string} value
   * @returns {Promise<boolean>}
   */
  async fillTextFieldNearLabel(labelContains, value) {
    return this.fillTextFieldBelowAnchor(labelContains, labelContains, value, 400);
  }

  /**
   * @returns {Promise<number>}
   */
  async fillRequiredTouristAndBuyerData() {
    const sections = [
      {
        anchor: 'Взрослый 1',
        fields: [
          { label: 'Фамилия на латинице', value: 'IVANOV' },
          { label: 'Имя на латинице', value: 'IVAN' },
          { label: 'Серия', value: '1234' },
          { label: 'Номер', value: '567890' },
        ],
      },
      {
        anchor: 'Взрослый 2',
        fields: [
          { label: 'Фамилия на латинице', value: 'PETROV' },
          { label: 'Имя на латинице', value: 'PETER' },
          { label: 'Серия', value: '4321' },
          { label: 'Номер', value: '098765' },
          { label: 'Адрес проживания', value: 'Moscow Test Street 1' },
        ],
      },
      {
        anchor: 'Младенец',
        fields: [
          { label: 'Фамилия на латинице', value: 'SMIRNOVA' },
          { label: 'Имя на латинице', value: 'ANNA' },
        ],
      },
    ];

    let filled = 0;

    for (const section of sections) {
      for (const field of section.fields) {
        const ok = await this.fillTextFieldBelowAnchor(section.anchor, field.label, field.value);
        if (ok) {
          filled += 1;
        }
      }
    }

    return filled;
  }

  /**
   * @returns {Promise<string>}
   */
  async tapContinueButton() {
    await this.scrollToTextContains('Продолжить');
    const selector = await this._anyDisplayed(this.elements.continueButton, 5000);

    if (selector) {
      await this.click(selector);
      return selector;
    }

    for (const point of await ratioPoints(this.driver, tapCoordinateSets.localeContinue.ratios)) {
      await tapAtPixel(this.driver, point.x, point.y);
      await idlePause(this.driver, 800);

      if (!(await this.isOnTouristDataForm())) {
        return `tap@(${point.x},${point.y})`;
      }
    }

    throw new Error('Кнопка «Продолжить» не нажата');
  }

  /**
   * @param {number} [timeout]
   * @returns {Promise<boolean>}
   */
  async waitForProceedAfterContinue(timeout = 45000) {
    try {
      await this.driver.waitUntil(async () => !(await this.isOnTouristDataForm()), {
        timeout,
        interval: 800,
        timeoutMsg: 'После «Продолжить» экран «Данные туристов» не закрылся',
      });
      return true;
    } catch {
      return !(await this.isOnTouristDataForm());
    }
  }
}
