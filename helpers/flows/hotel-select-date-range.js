import { getMonthShort } from '../dates.js';
import { uiPause } from '../visual.js';
import { HotelRangeCalendarScreen, HotelsScreen } from '../../page-objects/index.js';

/**
 * Таб «Отели» → тап по полю дат → диапазон в календаре → «Применить».
 *
 * @param {{ daysAhead?: number, nights?: number, driver?: import('webdriverio').Browser }} [options]
 */
export async function hotelSelectDateRange(options = {}) {
  const { daysAhead = 120, nights = 7, driver = browser } = options;

  const hotels = new HotelsScreen();
  const calendar = new HotelRangeCalendarScreen();

  await hotels.waitForLoaded();

  await uiPause(driver, 'открываем календарь — тап по полю дат');
  const calendarOpenTap = await hotels.openCalendar();
  await calendar.waitForLoaded();

  await uiPause(driver, `выбираем диапазон ${nights} дн.`);
  const range = await calendar.selectRange(daysAhead, nights);

  await hotels.waitForLoaded();

  return {
    hotels,
    calendar,
    calendarOpenTap,
    startDate: range.startDate,
    endDate: range.endDate,
    nights: range.nights,
    swipes: range.swipes,
    startTap: range.startTap,
    endTap: range.endTap,
    selectedMonthShort: getMonthShort(range.startDate),
    hasMonth: await hotels.hasDateWithMonth(getMonthShort(range.startDate)),
  };
}
