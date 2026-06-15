/** Фиксированные нерабочие праздники РФ (месяц 0-based). */
const RU_FIXED_HOLIDAYS = [
  { month: 0, from: 1, to: 8 },
  { month: 1, day: 23 },
  { month: 2, day: 8 },
  { month: 4, day: 1 },
  { month: 4, day: 9 },
  { month: 5, day: 12 },
  { month: 10, day: 4 },
];

const RU_MONTH_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

/** Подстрока заголовка месяца в календаре (UiAutomator textContains). */
const RU_MONTH_SCROLL_MARKERS = [
  'январ',
  'феврал',
  'март',
  'апрел',
  'мая',
  'июн',
  'июл',
  'август',
  'сентябр',
  'октябр',
  'ноябр',
  'декабр',
];

/**
 * @param {Date} date
 * @param {number} days
 * @returns {Date}
 */
export function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * @param {Date} date
 * @returns {boolean}
 */
export function isRussianPublicHoliday(date) {
  const month = date.getMonth();
  const day = date.getDate();

  for (const holiday of RU_FIXED_HOLIDAYS) {
    if (holiday.from && holiday.to && month === holiday.month) {
      if (day >= holiday.from && day <= holiday.to) {
        return true;
      }
    }

    if (holiday.day && month === holiday.month && day === holiday.day) {
      return true;
    }
  }

  return false;
}

/**
 * 1-е число месяца, на который приходится ~daysAhead дней от fromDate.
 * Если 1-е — праздник РФ, берём 1-е следующего месяца.
 * @param {number} [daysAhead]
 * @param {Date} [fromDate]
 * @returns {Date}
 */
export function pickMonthFirstDay(daysAhead = 120, fromDate = new Date()) {
  const anchor = addDays(fromDate, daysAhead);
  let candidate = new Date(anchor.getFullYear(), anchor.getMonth(), 1);

  while (isRussianPublicHoliday(candidate)) {
    candidate = new Date(candidate.getFullYear(), candidate.getMonth() + 1, 1);
  }

  return candidate;
}

/**
 * Диапазон для отелей: 1-е число целевого месяца + nights дней (заезд → выезд).
 * @param {number} [daysAhead]
 * @param {number} [nights]
 * @param {Date} [fromDate]
 * @returns {{ startDate: Date, endDate: Date, nights: number }}
 */
export function pickHotelDateRange(daysAhead = 120, nights = 7, fromDate = new Date()) {
  const startDate = pickMonthFirstDay(daysAhead, fromDate);
  const endDate = addDays(startDate, nights);
  return { startDate, endDate, nights };
}

/**
 * @param {Date} date
 * @returns {string}
 */
export function getMonthShort(date) {
  return RU_MONTH_SHORT[date.getMonth()];
}

const RU_MONTH_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

/**
 * @param {Date} date
 * @returns {string} «1 октября»
 */
export function formatRuDayMonthGenitive(date) {
  return `${date.getDate()} ${RU_MONTH_GENITIVE[date.getMonth()]}`;
}

/**
 * @param {Date} from
 * @param {Date} to
 * @returns {number}
 */
export function monthsBetween(from, to) {
  return (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
}

/**
 * @param {Date} date
 * @returns {string}
 */
export function formatRuDayMonth(date) {
  return `${date.getDate()} ${RU_MONTH_SHORT[date.getMonth()]}`;
}

/**
 * @param {Date} date
 * @returns {number}
 */
export function getDayOfMonth(date) {
  return date.getDate();
}

/**
 * @param {Date} date
 * @returns {string}
 */
export function getMonthScrollMarker(date) {
  return RU_MONTH_SCROLL_MARKERS[date.getMonth()];
}

/**
 * Колонка дня в сетке календаря (Пн=0 … Вс=6).
 * @param {Date} date
 * @returns {number}
 */
export function getCalendarColumn(date) {
  const firstOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
  const firstCol = (firstOfMonth.getDay() + 6) % 7;
  return (firstCol + date.getDate() - 1) % 7;
}

/**
 * Строка дня в сетке календаря (0 — первая неделя месяца).
 * @param {Date} date
 * @returns {number}
 */
export function getCalendarRow(date) {
  const firstOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
  const firstCol = (firstOfMonth.getDay() + 6) % 7;
  return Math.floor((firstCol + date.getDate() - 1) / 7);
}
