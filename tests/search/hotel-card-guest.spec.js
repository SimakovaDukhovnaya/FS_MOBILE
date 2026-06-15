import {
  formatRuDayMonth,
  isRussianPublicHoliday,
} from '../../helpers/dates.js';
import { bootstrapToHome } from '../../helpers/flows/app-bootstrap.js';
import { hotelSearchToResults } from '../../helpers/flows/hotel-search-to-results.js';
import { check, step } from '../../helpers/steps.js';
import { uiPause } from '../../helpers/visual.js';

const APP_PACKAGE = process.env.APP_PACKAGE || 'com.tui.fstravel';

/**
 * TK657 — поиск отелей → выдача (гость).
 *
 * Пока выдача общая (не hotel-only): тег «Отели» с лупой и карточка — в hotel-search-to-card.js,
 * подключим когда на выдаче появится отельный фильтр.
 */
describe('TK657: отели — поиск до выдачи', () => {
  it('после онбординга формирует поиск отелей и доходит до выдачи', async () => {
    await step('Запуск: package приложения', async () => {
      const packageName = await browser.getCurrentPackage();
      check('package приложения', () => {
        expect(packageName).toBe(APP_PACKAGE);
      });
    });

    await step('Bootstrap: локаль, онбординг, тултип-тур', async () => {
      const boot = await bootstrapToHome(browser);
      check('главный экран загружен', () => {
        expect(boot.homeLoaded).toBe(true);
      });
      check('тултип-тур: 4 шага', () => {
        expect(boot.tooltipTaps).toHaveLength(4);
      });
    });

    await step('Поиск отелей → выдача', async () => {
      await uiPause(browser, 'формируем поиск отелей и жмём «Найти»');
      const search = await hotelSearchToResults({ driver: browser, waitForCards: false });

      check('тап «Найти»', () => {
        expect(search.findTap).toBeTruthy();
      });
      check('заезд — 1-е число', () => {
        expect(search.startDate.getDate()).toBe(1);
      });
      check('диапазон 7 дней', () => {
        const diffDays = Math.round(
          (search.endDate.getTime() - search.startDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        expect(diffDays).toBe(7);
      });
      check('заезд не попадает на праздник РФ', () => {
        expect(isRussianPublicHoliday(search.startDate)).toBe(false);
      });
      check('экран выдачи открыт', () => {
        expect(search.resultsLoaded).toBe(true);
      });

      console.log(
        `[TK657] ${formatRuDayMonth(search.startDate)} — ${formatRuDayMonth(search.endDate)}`
      );
    });
  });
});
