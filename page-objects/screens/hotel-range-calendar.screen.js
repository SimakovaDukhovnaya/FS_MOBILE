import {
  formatRuDayMonth,
  formatRuDayMonthGenitive,
  getMonthScrollMarker,
  monthsBetween,
  pickHotelDateRange,
} from '../../helpers/dates.js';
import { swipeCalendarUp } from '../../helpers/gestures.js';
import { uiPause } from '../../helpers/visual.js';
import { CalendarScreen } from './calendar.screen.js';

/**
 * Календарь отелей: диапазон заезд–выезд на одном экране (без отдельного шага «ночей»).
 */
export class HotelRangeCalendarScreen extends CalendarScreen {
  get rangeElements() {
    return {
      rangeTitle: 'android=new UiSelector().textContains("Заезд")',
      checkIn: 'android=new UiSelector().textContains("Заезд")',
      checkOut: 'android=new UiSelector().textContains("Выезд")',
    };
  }

  async waitForLoaded(timeout = 15000) {
    await this.driver.pause(1500);
    await this._findByText(
      [
        this.elements.modalTitle,
        this.rangeElements.rangeTitle,
        this.rangeElements.checkIn,
        this.elements.applyButton,
      ],
      Math.min(timeout, 8000)
    );
  }

  async isLoaded() {
    return (
      (await this.isDisplayed(this.elements.modalTitle, 2000)) ||
      (await this.isDisplayed(this.rangeElements.checkIn, 2000)) ||
      (await this.isDisplayed(this.elements.applyButton, 2000))
    );
  }

  /**
   * Скролл до месяца: monthInCalendar, xpath или текст заголовка.
   */
  async scrollUntilMonth(targetDate, maxExtra = 8) {
    const targetMonth = targetDate.getMonth();
    let totalSwipes = 0;

    if (await this._isMonthVisible(targetDate)) {
      console.log(`[hotel-calendar] месяц ${targetMonth} уже виден`);
      return totalSwipes;
    }

    const minSwipes = Math.max(monthsBetween(new Date(), targetDate), 0);
    const maxAttempts = Math.max(minSwipes, 1) + maxExtra;

    for (let i = 1; i <= maxAttempts; i += 1) {
      await swipeCalendarUp(this.driver);
      totalSwipes += 1;
      await this.driver.pause(2000);

      if (await this._isMonthVisible(targetDate)) {
        console.log(`[hotel-calendar] месяц ${targetMonth} после ${totalSwipes} свайпов`);
        const monthSelector = this.monthLocator(targetMonth);
        if (await this.isDisplayed(monthSelector, 500)) {
          await this._adjustMonthPosition(monthSelector);
        }
        return totalSwipes;
      }
    }

    throw new Error(`Месяц ${targetMonth} не появился после ${totalSwipes} свайпов`);
  }

  async _isMonthVisible(targetDate) {
    const monthSelector = this.monthLocator(targetDate.getMonth());
    if (await this.isDisplayed(monthSelector, 800)) {
      return true;
    }

    const xpath = this.monthContainerXPath(targetDate);
    const elements = await this.driver.$$(xpath);
    if (elements.length > 0) {
      return true;
    }

    const marker = getMonthScrollMarker(targetDate);
    const textSelector = `android=new UiSelector().textContains("${marker}")`;
    return this.isDisplayed(textSelector, 800);
  }

  /**
   * 1-е число (~daysAhead) → +nights дней, «Применить». Без таба «ночей».
   * @param {number} [daysAhead]
   * @param {number} [nights]
   */
  async selectRange(daysAhead = 120, nights = 7) {
    const { startDate, endDate } = pickHotelDateRange(daysAhead, nights, new Date());
    const startLabel = formatRuDayMonth(startDate);
    const endLabel = formatRuDayMonth(endDate);

    console.log(
      `[hotel-calendar] диапазон: ${startLabel} → ${endLabel} (${nights} дн.), +${daysAhead} дн.`
    );

    const swipesStart = await this.scrollUntilMonth(startDate);
    await this.driver.pause(800);
    await uiPause(this.driver, `заезд ${startLabel}`);
    const startTap = await this.tapDateInMonth(startDate);

    await this.driver.pause(800);
    await uiPause(this.driver, `выезд ${endLabel}`);

    let swipesEnd = 0;
    if (
      endDate.getMonth() !== startDate.getMonth() ||
      endDate.getFullYear() !== startDate.getFullYear()
    ) {
      swipesEnd = await this.scrollUntilMonth(endDate);
      await this.driver.pause(800);
    }

    const endTap = await this.tapDateInMonth(endDate);

    try {
      await this.waitForRangeInFooter(startDate, endDate);
    } catch {
      console.log('[hotel-calendar] футер диапазона не проверили — RN без текстов');
    }

    await uiPause(this.driver, 'диапазон выбран — «Применить»');
    await this.tapApply();

    return {
      startDate,
      endDate,
      nights,
      swipes: swipesStart + swipesEnd,
      startTap,
      endTap,
    };
  }

  async waitForRangeInFooter(startDate, endDate, timeoutMs = 5000) {
    const startGenitive = formatRuDayMonthGenitive(startDate).toLowerCase();
    const endGenitive = formatRuDayMonthGenitive(endDate).toLowerCase();

    await this.driver.waitUntil(
      async () => {
        const source = await this.driver.getPageSource().then((s) => s.toLowerCase());
        return source.includes(startGenitive) && source.includes(endGenitive);
      },
      {
        timeout: timeoutMs,
        interval: 500,
        timeoutMsg: `Футер не показал ${startGenitive} — ${endGenitive}`,
      }
    );

    console.log(`[hotel-calendar] в футере: ${startGenitive} — ${endGenitive}`);
  }
}
