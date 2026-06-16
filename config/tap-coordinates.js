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
};
