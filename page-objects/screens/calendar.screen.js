import {
  formatRuDayMonth,
  formatRuDayMonthGenitive,
  getMonthShort,
  monthsBetween,
  pickMonthFirstDay,
} from '../../helpers/dates.js';
import { swipeCalendarUp, tapAtRatio } from '../../helpers/gestures.js';
import { uiPause } from '../../helpers/visual.js';
import { BaseScreen } from '../base.screen.js';

/**
 * Календарь даты вылета — по образцу funsun-mobile/__tests__.
 *
 * Accessibility id в APK Fun&Sun:
 * - monthInCalendar_{0-11}
 * - date_{day}
 * - applyDateButton
 */
export class CalendarScreen extends BaseScreen {
  dateTabRatio = { x: 0.28, y: 0.135 };

  get elements() {
    return {
      modalTitle: 'android=new UiSelector().text("Когда?")',
      dateTab: 'android=new UiSelector().text("Дата поездки")',
      durationQuestion: 'android=new UiSelector().text("На сколько nочей?")',
      applyButton: '~applyDateButton',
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

  async waitForLoaded(timeout = 15000) {
    await this.driver.pause(1500);
    await this._findByText([this.elements.modalTitle, this.elements.dateTab], Math.min(timeout, 8000));
  }

  async isLoaded() {
    return (
      (await this.isDisplayed(this.elements.modalTitle, 2000)) ||
      (await this.isDisplayed(this.elements.dateTab, 2000))
    );
  }

  async switchToDateTab() {
    const selector = await this._findByText([this.elements.dateTab], 5000);
    if (selector) {
      await this.click(selector);
    } else {
      await tapAtRatio(this.driver, this.dateTabRatio);
    }

    await this.driver.pause(1200);

    if (await this.isDisplayed('android=new UiSelector().text("На сколько ночей?")', 1500)) {
      await tapAtRatio(this.driver, this.dateTabRatio);
      await this.driver.pause(1200);
    }
  }

  /**
   * +daysAhead → 1-е число месяца (без праздников РФ), скролл, тап по дате, «Применить».
   */
  async selectMonthFirstDay(daysAhead = 120) {
    const targetDate = pickMonthFirstDay(daysAhead, new Date());
    const targetMonth = targetDate.getMonth();
    const targetDay = targetDate.getDate();
    const targetLabel = formatRuDayMonth(targetDate);

    console.log(
      `[calendar] цель: ${targetDay}-е число ${targetLabel} ` +
        `(monthInCalendar_${targetMonth}, +${daysAhead} дн.)`
    );

    await this.switchToDateTab();

    const swipes = await this.scrollUntilMonth(targetDate);
    await this.driver.pause(800);
    await uiPause(this.driver, `тапаем ${targetLabel}`);

    const dayTap = await this.tapDateInMonth(targetDate);

    try {
      await this.waitForDateInFooter(targetDate);
    } catch {
      console.warn(`[calendar] футер не показал ${targetLabel} — повторный тап даты`);
      await this.tapDateInMonth(targetDate);
      await this.waitForDateInFooter(targetDate, 10000);
    }

    await uiPause(this.driver, 'дата выбрана — «Применить»');
    await this.tapApply();

    return { date: targetDate, swipes, dayTap };
  }

  async scrollUntilMonth(targetDate, maxExtra = 8) {
    const targetMonth = targetDate.getMonth();
    const monthSelector = this.monthLocator(targetMonth);
    const minSwipes = Math.max(monthsBetween(new Date(), targetDate), 0);
    let totalSwipes = 0;

    if (await this.isDisplayed(monthSelector, 1500)) {
      console.log(`[calendar] monthInCalendar_${targetMonth} уже виден`);
      return totalSwipes;
    }

    const maxAttempts = Math.max(minSwipes, 1) + maxExtra;

    for (let i = 1; i <= maxAttempts; i += 1) {
      await swipeCalendarUp(this.driver);
      totalSwipes += 1;
      await this.driver.pause(2000);

      if (await this.isDisplayed(monthSelector, 1000)) {
        console.log(`[calendar] monthInCalendar_${targetMonth} после ${totalSwipes} свайпов`);
        await this._adjustMonthPosition(monthSelector);
        return totalSwipes;
      }
    }

    throw new Error(`monthInCalendar_${targetMonth} не появился после ${totalSwipes} свайпов`);
  }

  /** Поднимаем месяц, если заголовок слишком низко — иначе не видны даты. */
  async _adjustMonthPosition(monthSelector) {
    const element = await this.driver.$(monthSelector);
    if (!(await element.isDisplayed().catch(() => false))) {
      return;
    }

    const location = await element.getLocation();
    const { height } = await this.driver.getWindowRect();

    if (location.y > height * 0.55) {
      console.log(`[calendar] месяц низко (y=${location.y}), доп. свайп`);
      await swipeCalendarUp(this.driver);
      await this.driver.pause(2000);
    }
  }

  async tapDateInMonth(targetDate) {
    const day = targetDate.getDate();
    const label = formatRuDayMonth(targetDate);
    const xpath = this.exactDateXPath(targetDate);

    let elements = await this.driver.$$(xpath);
    console.log(`[calendar] xpath даты ${day}: найдено ${elements.length}`);

    if (elements.length > 0) {
      const element = elements[0];
      await this._clickDateElement(element, day);
      return `xpath content-desc="${day}" [${label}]`;
    }

    const a11ySelector = this.dateLocator(day);
    if (await this.isDisplayed(a11ySelector, 3000)) {
      await this.click(a11ySelector);
      await this.driver.pause(1500);
      console.log(`[calendar] тап date_${day} (accessibility)`);
      return `a11y date_${day} [${label}]`;
    }

    throw new Error(`Не найдена дата ${day} в monthInCalendar_${targetDate.getMonth()}`);
  }

  async _clickDateElement(element, day) {
    const location = await element.getLocation();
    const size = await element.getSize();
    console.log(
      `[calendar] тап даты ${day}: x=${location.x}, y=${location.y}, ` +
        `w=${size.width}, h=${size.height}`
    );

    try {
      const elementId = element.elementId;
      await this.driver.execute('mobile: clickGesture', { elementId });
    } catch {
      await element.click();
    }

    await this.driver.pause(1500);
  }

  async waitForDateInFooter(targetDate, timeoutMs = 15000) {
    const day = String(targetDate.getDate());
    const genitive = formatRuDayMonthGenitive(targetDate).toLowerCase();
    const shortLabel = formatRuDayMonth(targetDate).toLowerCase();
    const monthPart = genitive.split(' ').slice(1).join(' ');

    await this.driver.waitUntil(
      async () => {
        const source = await this.driver.getPageSource();
        const normalized = source.toLowerCase();
        return (
          normalized.includes(genitive) ||
          normalized.includes(shortLabel) ||
          (normalized.includes(day) && monthPart && normalized.includes(monthPart))
        );
      },
      {
        timeout: timeoutMs,
        interval: 500,
        timeoutMsg: `Футер не показал ${formatRuDayMonthGenitive(targetDate)}`,
      }
    );

    console.log(`[calendar] в футере выбрано: ${formatRuDayMonthGenitive(targetDate)}`);
  }

  async tapApply() {
    const apply = await this.driver.$(this.elements.applyButton);
    await apply.waitForDisplayed({ timeout: 10000 });
    await apply.click();
    await this.driver.pause(2000);
    console.log('[calendar] нажали applyDateButton');
  }

  async _findByText(selectors, timeout) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
      for (const selector of selectors) {
        if (await this.isDisplayed(selector, 500)) {
          return selector;
        }
      }
      await this.driver.pause(300);
    }

    return null;
  }
}
