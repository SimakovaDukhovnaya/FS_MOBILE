import {
  formatRuDayMonth,
  formatRuDayMonthGenitive,
  getMonthScrollMarker,
  monthsBetween,
  pickHotelDateRange,
} from '../../helpers/dates.js';
import { swipeCalendarUp, tapAtRatio } from '../../helpers/gestures.js';
import { idlePause, uiPause } from '../../helpers/visual.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Календарь hotel-only: диапазон «Заезд» → «Выезд» на одном экране.
 * Не путать с туровым CalendarScreen («Когда?» + «На сколько ночей?»).
 */
export class HotelRangeCalendarScreen extends BaseScreen {
  /** Fallback: середина сетки месяцев, выше «гибких дат» / ±N ночей */
  calendarScrollRatio = { startY: 0.55, endY: 0.28, x: 0.5 };

  get elements() {
    return {
      checkIn: 'android=new UiSelector().textContains("Заезд")',
      checkOut: 'android=new UiSelector().textContains("Выезд")',
      applyButton: '~applyDateButton',
      applyByText: 'android=new UiSelector().text("Применить")',
      whenTitle: 'android=new UiSelector().text("Когда?")',
      tourDateTab: 'android=new UiSelector().text("Дата поездки")',
      tourDuration: 'android=new UiSelector().textContains("На сколько")',
      exactDatesTab: [
        'android=new UiSelector().text("Точные даты")',
        'android=new UiSelector().textContains("Точные")',
      ],
      flexibleDatesTab: [
        'android=new UiSelector().text("Гибкие даты")',
        'android=new UiSelector().textContains("Гибк")',
      ],
      flexibleNightChip: [
        'android=new UiSelector().textContains("±1")',
        'android=new UiSelector().textContains("± 1")',
        'android=new UiSelector().textContains("±2")',
        'android=new UiSelector().textContains("± 2")',
      ],
    };
  }

  monthLocator(monthIndex) {
    return `android=new UiSelector().description("monthInCalendar_${monthIndex}")`;
  }

  dateLocator(day) {
    return `android=new UiSelector().descriptionStartsWith("date_${day}")`;
  }

  monthContainerXPath(targetDate) {
    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');
    return `//*[@resource-id="undefined.item_${year}-${month}"]`;
  }

  exactDateXPath(targetDate) {
    const day = targetDate.getDate();
    return `${this.monthContainerXPath(targetDate)}//*[@clickable="true" and @content-desc="${day}"]`;
  }

  /**
   * Hotel-only диапазон: «Заезд/Выезд» или «Когда?» с двумя датами (без шага «На сколько ночей?»).
   * @param {number} [timeout]
   */
  async waitForLoaded(timeout = 15000) {
    await idlePause(this.driver,1500);

    await this.driver.waitUntil(async () => this.isRangeCalendar(), {
      timeout,
      interval: 500,
      timeoutMsg:
        'Не открылся hotel-only календарь диапазона. ' +
        'Ожидали две даты / «Заезд»–«Выезд», без турового шага «На сколько ночей?».',
    });

    console.log('[hotel-calendar] календарь диапазона открыт');
  }

  /** @returns {Promise<boolean>} */
  async isLoaded() {
    return this.isRangeCalendar();
  }

  /**
   * Диапазон отелей: две даты на одном экране.
   * В 3.27 заголовок может быть «Когда?», но сверху — заезд/выезд, не таб «На сколько ночей?».
   * @returns {Promise<boolean>}
   */
  async isRangeCalendar() {
    if (
      (await this.isDisplayed(this.elements.checkIn, 1000)) &&
      (await this.isDisplayed(this.elements.checkOut, 1000))
    ) {
      return true;
    }

    if (await this.isTourDurationCalendar()) {
      return false;
    }

    const hasApply =
      (await this.isDisplayed(this.elements.applyButton, 1000)) ||
      (await this.isDisplayed(this.elements.applyByText, 1000));

    if (!hasApply) {
      return false;
    }

    const source = (await this.driver.getPageSource()).toLowerCase();

    if (source.includes('–') || source.includes('—')) {
      return true;
    }

    if (await this.isDisplayed(this.elements.whenTitle, 800)) {
      return !(await this.isDisplayed(this.elements.tourDuration, 800));
    }

    return false;
  }

  /** Туровый календарь: таб «Дата поездки» / экран «На сколько ночей?» без диапазона. */
  async isTourDurationCalendar() {
    if (await this.isDisplayed(this.elements.tourDateTab, 800)) {
      return true;
    }

    if (!(await this.isDisplayed(this.elements.tourDuration, 800))) {
      return false;
    }

    const source = await this.driver.getPageSource();
    return !(source.includes('–') || source.includes('—'));
  }

  /**
   * 1-е число (~daysAhead) → +nights дней → «Применить».
   * @param {number} [daysAhead]
   * @param {number} [nights]
   */
  async selectRange(daysAhead = 120, nights = 7) {
    await this.waitForLoaded();
    await this._ensureExactDatesMode();

    const { startDate, endDate } = pickHotelDateRange(daysAhead, nights, new Date());
    const startLabel = formatRuDayMonth(startDate);
    const endLabel = formatRuDayMonth(endDate);

    console.log(
      `[hotel-calendar] диапазон: ${startLabel} → ${endLabel} (${nights} дн.), +${daysAhead} дн.`
    );

    const swipesStart = await this.scrollUntilMonth(startDate);
    await idlePause(this.driver,800);
    await uiPause(this.driver, `заезд ${startLabel}`);
    const startTap = await this.tapDateInMonth(startDate);

    await idlePause(this.driver,800);
    await uiPause(this.driver, `выезд ${endLabel}`);

    let swipesEnd = 0;
    if (
      endDate.getMonth() !== startDate.getMonth() ||
      endDate.getFullYear() !== startDate.getFullYear()
    ) {
      swipesEnd = await this.scrollUntilMonth(endDate);
      await idlePause(this.driver,800);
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

  async scrollUntilMonth(targetDate, maxExtra = 16) {
    const targetMonth = targetDate.getMonth();
    let totalSwipes = 0;

    if (await this._isMonthVisible(targetDate)) {
      console.log(`[hotel-calendar] месяц ${targetMonth} уже виден`);
      return totalSwipes;
    }

    const minSwipes = Math.max(monthsBetween(new Date(), targetDate), 0);
    const maxAttempts = Math.max(minSwipes, 1) + maxExtra;

    for (let i = 1; i <= maxAttempts; i += 1) {
      const bounds = await this._getCalendarScrollBounds();
      await swipeCalendarUp(this.driver, bounds);
      totalSwipes += 1;

      if (i % 4 === 0) {
        await this._scrollCalendarViaGesture(bounds);
        totalSwipes += 1;
        await idlePause(this.driver, 1200);
      }

      await idlePause(this.driver, 1200);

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

  /**
   * Свайп только по сетке месяцев — не по блоку «гибкие даты» / ±N ночей внизу.
   *
   * @returns {Promise<{ x: number, startY: number, endY: number }>}
   */
  async _getCalendarScrollBounds() {
    const { width, height } = await this.driver.getWindowRect();
    let topY = Math.round(height * 0.2);
    let bottomY = Math.round(height * 0.52);

    for (const selectors of [
      this.elements.flexibleNightChip,
      this.elements.flexibleDatesTab,
    ]) {
      for (const selector of selectors) {
        if (!(await this.isDisplayed(selector, 400))) {
          continue;
        }

        const location = await this.$(selector).getLocation();
        bottomY = Math.min(bottomY, location.y - 20);
        break;
      }
    }

    for (let monthIndex = 0; monthIndex < 12; monthIndex += 1) {
      const selector = this.monthLocator(monthIndex);
      if (!(await this.isDisplayed(selector, 300))) {
        continue;
      }

      const location = await this.$(selector).getLocation();
      topY = Math.max(topY, location.y + 24);
      break;
    }

    const containers = await this.driver.$$('//*[contains(@resource-id,"undefined.item_")]');
    for (const container of containers) {
      if (!(await container.isDisplayed().catch(() => false))) {
        continue;
      }

      const location = await container.getLocation();
      const size = await container.getSize();
      if (location.y < height * 0.12 || location.y > height * 0.7) {
        continue;
      }

      topY = Math.max(topY, location.y + 16);
      bottomY = Math.min(bottomY, location.y + size.height - 16);
      break;
    }

    if (bottomY - topY < Math.round(height * 0.12)) {
      topY = Math.round(height * 0.22);
      bottomY = Math.round(height * 0.52);
    }

    const bounds = {
      x: 0.5,
      startY: Math.min(0.58, bottomY / height),
      endY: Math.max(0.24, topY / height),
    };

    console.log(
      `[hotel-calendar] scroll bounds y ${Math.round(bounds.endY * height)}→${Math.round(bounds.startY * height)}`
    );

    return bounds;
  }

  /**
   * Если открыт режим «Гибкие даты» — переключаем на «Точные даты».
   */
  async _ensureExactDatesMode() {
    for (const selector of this.elements.exactDatesTab) {
      if (!(await this.isDisplayed(selector, 800))) {
        continue;
      }

      await this.click(selector);
      await idlePause(this.driver, 500);
      console.log('[hotel-calendar] выбран режим «Точные даты»');
      return;
    }
  }

  /**
   * @param {{ x: number, startY: number, endY: number }} bounds
   */
  async _scrollCalendarViaGesture(bounds) {
    const { width, height } = await this.driver.getWindowRect();
    const top = Math.round(height * bounds.endY);
    const bottom = Math.round(height * bounds.startY);

    await this.driver.execute('mobile: scrollGesture', {
      left: Math.round(width * 0.08),
      top,
      width: Math.round(width * 0.84),
      height: Math.max(Math.round(height * 0.12), bottom - top),
      direction: 'down',
      percent: 0.85,
    });
  }

  async _isMonthVisible(targetDate) {
    const monthSelector = this.monthLocator(targetDate.getMonth());
    if (await this.isDisplayed(monthSelector, 800)) {
      return true;
    }

    const xpath = this.monthContainerXPath(targetDate);
    const elements = await this.driver.$$(xpath);
    for (const element of elements) {
      if (await element.isDisplayed().catch(() => false)) {
        return true;
      }
    }

    const marker = getMonthScrollMarker(targetDate);
    const textSelector = `android=new UiSelector().textContains("${marker}")`;
    if (await this.isDisplayed(textSelector, 800)) {
      return true;
    }

    const source = await this.driver.getPageSource();
    return source.toLowerCase().includes(marker.toLowerCase());
  }

  async _adjustMonthPosition(monthSelector) {
    const element = await this.driver.$(monthSelector);
    if (!(await element.isDisplayed().catch(() => false))) {
      return;
    }

    const location = await element.getLocation();
    const { height } = await this.driver.getWindowRect();

    if (location.y > height * 0.55) {
      const bounds = await this._getCalendarScrollBounds();
      await swipeCalendarUp(this.driver, bounds);
      await idlePause(this.driver, 1200);
    }
  }

  async tapDateInMonth(targetDate) {
    const day = targetDate.getDate();
    const label = formatRuDayMonth(targetDate);
    const xpath = this.exactDateXPath(targetDate);

    const elements = await this.driver.$$(xpath);
    console.log(`[hotel-calendar] xpath даты ${day}: найдено ${elements.length}`);

    if (elements.length > 0) {
      await this._clickDateElement(elements[0], day);
      return `xpath content-desc="${day}" [${label}]`;
    }

    const a11ySelector = this.dateLocator(day);
    if (await this.isDisplayed(a11ySelector, 3000)) {
      await this.click(a11ySelector);
      await idlePause(this.driver,1500);
      return `a11y date_${day} [${label}]`;
    }

    throw new Error(`Не найдена дата ${day} в monthInCalendar_${targetDate.getMonth()}`);
  }

  async _clickDateElement(element, day) {
    const location = await element.getLocation();
    const size = await element.getSize();
    console.log(
      `[hotel-calendar] тап даты ${day}: x=${location.x}, y=${location.y}, ` +
        `w=${size.width}, h=${size.height}`
    );

    try {
      await this.driver.execute('mobile: clickGesture', { elementId: element.elementId });
    } catch {
      await element.click();
    }

    await idlePause(this.driver,1500);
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

  async tapApply() {
    if (await this.isDisplayed(this.elements.applyButton, 3000)) {
      await this.click(this.elements.applyButton);
      await idlePause(this.driver,2000);
      console.log('[hotel-calendar] нажали applyDateButton');
      return;
    }

    if (await this.isDisplayed(this.elements.applyByText, 3000)) {
      await this.click(this.elements.applyByText);
      await idlePause(this.driver,2000);
      console.log('[hotel-calendar] нажали «Применить»');
      return;
    }

    const point = await tapAtRatio(this.driver, { x: 0.5, y: 0.92 });
    await idlePause(this.driver,2000);
    console.log(`[hotel-calendar] «Применить» по координатам (${point.x},${point.y})`);
  }
}
