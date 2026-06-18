/**
 * Калибровка ratio/offset для tap по UI, когда селекторы нестабильны.
 * Основной девайс: 98101FFBA002EV, 1440×3040.
 *
 * При смене разрешения или aspect ratio добавляйте fallback-точки ниже,
 * primary не меняйте без ручной проверки на целевом девайсе.
 */
export const TAP_CALIBRATION = {
  device: '98101FFBA002EV',
  resolution: '1440x3040',
};

export const tapCoordinateSets = {
  /**
   * «Продолжить» на экране выбора региона (локаль).
   * Primary: tap (720, 2903) на 1440×3040 → y≈95.5%.
   */
  localeContinue: {
    ratios: [
      { x: 0.5, y: 0.955, note: 'primary — sticky «Продолжить»' },
      { x: 0.5, y: 0.92, note: 'fallback — чуть выше' },
      { x: 0.5, y: 0.88, note: 'fallback — выше' },
      { x: 0.5, y: 0.85, note: 'fallback — ещё выше' },
    ],
  },

  /**
   * «Начать» на экране онбординга.
   */
  onboardingStart: {
    ratios: [
      { x: 0.5, y: 0.875, note: 'primary — «Начать»' },
      { x: 0.5, y: 0.92, note: 'fallback — чуть ниже' },
      { x: 0.5, y: 0.85, note: 'fallback — выше' },
      { x: 0.5, y: 0.955, note: 'fallback — sticky низ' },
    ],
  },

  /**
   * Pill «Отель» на выдаче (лупа, левая часть «Отель | Карта»).
   * Primary: tap (605, 2655) на 1440×3040.
   */
  resultsHotelSearchButton: {
    ratios: [
      { x: 0.42, y: 0.873, note: 'primary — verified adb tap 605,2655' },
      { x: 0.4, y: 0.865, note: 'fallback — чуть выше и левее' },
      { x: 0.44, y: 0.878, note: 'fallback — чуть правее' },
      { x: 0.42, y: 0.885, note: 'fallback — ниже, если pill опустился' },
    ],
  },

  /**
   * Кружок (radio) справа в строке отеля в шите «Поиск отеля».
   * Primary: tap (1354, 972) → x=94% width, y=центр строки названия.
   */
  hotelSheetRadioX: {
    ratios: [0.94, 0.92, 0.96, 0.9, 0.88],
    yOffsets: [
      { dy: 0, note: 'центр строки' },
      { dy: -12, note: 'fallback — чуть выше' },
      { dy: 12, note: 'fallback — чуть ниже' },
    ],
  },

  /**
   * Чекбокс слева от подписи в шите «Фильтры» (напр. «Анталья»).
   * Primary: offset = height × 1.15 слева от label; verified tap ~ (90, 1170).
   */
  filterCheckboxLeft: {
    offsetHeightMultipliers: [1.15, 1.0, 1.3, 0.9],
    xMin: 24,
    fixedXRatios: [0.0625, 0.055, 0.07],
  },

  /**
   * Sticky CTA «Выбрать номер» — самый низ экрана, НЕ блок «Выбор перелёта» выше.
   * Primary: tap (720, 2710) на 1440×3040 → y≈89.1%.
   */
  chooseRoomButton: {
    ratios: [
      { x: 0.5, y: 0.891, note: 'primary — sticky «Выбрать номер»' },
      { x: 0.5, y: 0.905, note: 'fallback — чуть ниже' },
      { x: 0.5, y: 0.878, note: 'fallback — чуть выше sticky' },
    ],
  },

  /**
   * Жёлтая CTA «Выбор перелёта» на шаге «Выбор номера» (карточки тарифов).
   * Primary: tap (720, 2900) на 1440×3040 → y≈95.4%.
   */
  flightSelectFromRoomPackage: {
    ratios: [
      { x: 0.5, y: 0.954, note: 'primary — verified probe tap 720,2900' },
      { x: 0.5, y: 0.941, note: 'fallback — чуть выше' },
      { x: 0.5, y: 0.965, note: 'fallback — чуть ниже' },
    ],
  },

  /**
   * «Перейти к данным туристов» на экране «Выберите перелёт».
   * Primary: tap (720, 2900) на 1440×3040.
   */
  flightProceedToTouristData: {
    ratios: [
      { x: 0.5, y: 0.954, note: 'primary — verified probe tap 720,2900' },
      { x: 0.5, y: 0.941, note: 'fallback — чуть выше' },
    ],
  },

  /**
   * Закрыть overlay на «Данные туристов» — тап в любую область (серый или невидимый слой).
   * Primary: tap (720, 365) — серая зона; fallback — центр и карточка заказа.
   */
  touristDataDismissOverlay: {
    ratios: [
      { x: 0.5, y: 0.12, note: 'primary — серая зона над шапкой' },
      { x: 0.5, y: 0.5, note: 'fallback — центр экрана' },
      { x: 0.5, y: 0.28, note: 'fallback — карточка заказа' },
      { x: 0.15, y: 0.15, note: 'fallback — левый верх' },
      { x: 0.5, y: 0.08, note: 'fallback — под status bar' },
    ],
  },

  /**
   * «Подробнее о заказе» в карточке бронирования на «Данные туристов».
   * Primary: tap (500, 720) на 1440×3040.
   */
  touristDataOrderDetailsLink: {
    ratios: [
      { x: 0.35, y: 0.237, note: 'primary — verified tap 500,720' },
      { x: 0.35, y: 0.214, note: 'fallback — чуть выше' },
      { x: 0.5, y: 0.237, note: 'fallback — по центру ссылки' },
    ],
  },

  /**
   * «Отмена» в модалке «Избранное».
   * Primary: tap (720, 2812) на 1440×3040 — возврат на «Выбор перелёта».
   */
  favoriteModalCancel: {
    ratios: [
      { x: 0.5, y: 0.925, note: 'primary — verified tap 720,2812' },
      { x: 0.5, y: 0.918, note: 'fallback — чуть выше' },
      { x: 0.5, y: 0.935, note: 'fallback — чуть ниже' },
    ],
  },

  /**
   * «Добавить в Избранное» в модалке избранного.
   * Primary: tap (720, 2590) на 1440×3040 — жёлтая кнопка над «Отмена».
   */
  favoriteModalAdd: {
    ratios: [
      { x: 0.5, y: 0.852, note: 'primary — центр жёлтой «Добавить в Избранное»' },
      { x: 0.5, y: 0.835, note: 'fallback — чуть выше' },
      { x: 0.5, y: 0.868, note: 'fallback — чуть ниже' },
      { x: 0.5, y: 0.887, note: 'fallback — граница с «Отмена»' },
    ],
  },

  /**
   * Затемнённая область над модалкой «Избранное» — закрыть без «Отмена».
   * Primary: tap (720, 1064) на 1440×3040.
   */
  favoriteModalScrimDismiss: {
    ratios: [
      { x: 0.5, y: 0.35, note: 'primary — scrim над bottom sheet' },
      { x: 0.5, y: 0.28, note: 'fallback — выше, карточка заказа' },
      { x: 0.5, y: 0.42, note: 'fallback — ниже, граница модалки' },
    ],
  },

  /**
   * Крестик (X) в шапке «Детали бронирования» / «Данные туристов».
   * Primary: tap (72, 310) на 1440×3040.
   */
  touristDataCloseButton: {
    ratios: [
      { x: 0.05, y: 0.102, note: 'primary — verified tap 72,310' },
      { x: 0.06, y: 0.095, note: 'fallback — чуть выше' },
      { x: 0.05, y: 0.11, note: 'fallback — чуть ниже' },
    ],
  },
};
