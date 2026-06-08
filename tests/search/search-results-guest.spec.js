import {
  formatRuDayMonth,
  isRussianPublicHoliday,
} from '../../helpers/dates.js';
import { bootstrapToHome } from '../../helpers/flows/app-bootstrap.js';
import { tourSearchToResults } from '../../helpers/flows/tour-search-to-results.js';
import { check, step } from '../../helpers/steps.js';
import { uiPause } from '../../helpers/visual.js';

const APP_PACKAGE = process.env.APP_PACKAGE || 'com.tui.fstravel';

/**
 * Заготовка: выдача туров без авторизации.
 * Дальше отсюда — карточка отеля, фильтры, бронирование и т.д.
 */
describe('Выдача: без авторизации', () => {
  it('после онбординга открывает поиск туров и доходит до выдачи', async () => {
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

    await step('Поиск туров → выдача', async () => {
      await uiPause(browser, 'формируем поиск и жмём «Найти»');
      const search = await tourSearchToResults({ driver: browser });

      check('тап «Найти»', () => {
        expect(search.findTap).toBeTruthy();
      });
      check('выбранное число — 1-е', () => {
        expect(search.selectedDate.getDate()).toBe(1);
      });
      check('выбранная дата не попадает на праздник РФ', () => {
        expect(isRussianPublicHoliday(search.selectedDate)).toBe(false);
      });
      check('экран выдачи открыт', () => {
        expect(search.resultsLoaded).toBe(true);
      });

      console.log(
        `[search:guest] 1-е число: ${formatRuDayMonth(search.selectedDate)} (${search.selectedDate.toISOString().slice(0, 10)})`
      );
    });
  });
});
